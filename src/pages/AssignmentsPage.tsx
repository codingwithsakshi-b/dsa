import { ClipboardCheck, Search } from 'lucide-react'
import { useMemo, useState } from 'react'
import { EmptyState } from '../components/EmptyState'
import { PageHeader } from '../components/PageHeader'
import { StatusSelect } from '../components/StatusSelect'
import { Badge } from '../components/ui/badge'
import { Card } from '../components/ui/card'
import { useWorkspace } from '../hooks/useWorkspace'
import { useWorkspaceMutation } from '../hooks/useWorkspaceMutation'
import type { AssignmentProgress, AssignmentQuestion, TopicStatus } from '../types/domain'
import { getAssignmentProgress } from '../utils/progress'

const emptyAssignments: AssignmentQuestion[] = []

export function AssignmentsPage() {
  const { workspace } = useWorkspace()
  const { commit, saving, error } = useWorkspaceMutation()
  const [query, setQuery] = useState('')
  const [assignmentFilter, setAssignmentFilter] = useState('all')
  const [topicFilter, setTopicFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')
  const assignments = workspace?.assignments ?? emptyAssignments
  const assignmentNames = [...new Set(assignments.map((item) => item.assignment).filter(Boolean))]
  const topicNames = [...new Set(assignments.map((item) => item.topic).filter((value): value is string => Boolean(value)))].sort()

  const filtered = useMemo(() => {
    const search = query.trim().toLowerCase()
    return assignments.filter((item) => {
      const progress = getAssignmentProgress(workspace!, item)
      const matchesSearch = !search || [item.question, item.questionNumber, item.assignment, item.topic, progress.solution, progress.notes]
        .some((value) => value?.toLowerCase().includes(search))
      return matchesSearch
        && (assignmentFilter === 'all' || item.assignment === assignmentFilter)
        && (topicFilter === 'all' || item.topic === topicFilter)
        && (statusFilter === 'all' || progress.status === statusFilter)
    })
  }, [assignments, workspace, query, assignmentFilter, topicFilter, statusFilter])

  async function updateQuestion(questionId: string, patch: Partial<AssignmentProgress>) {
    await commit((current) => {
      const question = current.assignments.find((item) => item.id === questionId)
      if (!question) throw new Error('This assignment question is no longer in the imported workbook.')
      return {
        ...current,
        progress: {
          ...current.progress,
          assignments: {
            ...current.progress.assignments,
            [questionId]: { ...getAssignmentProgress(current, question), ...patch },
          },
        },
      }
    })
  }

  const completed = assignments.filter((question) => getAssignmentProgress(workspace!, question).status === 'completed').length

  return (
    <>
      <PageHeader eyebrow="Coursework" title="Assignment tracker" description="Track the actual assignment questions, solutions and solving status from your workbook." />
      {error && <p className="mb-4 rounded-xl bg-rose-50 p-3 text-xs text-rose-700" role="alert">{error}</p>}
      {saving && <p className="mb-4 text-xs text-muted" role="status">Saving your changes…</p>}
      <Card className="mb-5 p-4 sm:p-5">
        <div className="grid gap-3 md:grid-cols-[minmax(220px,1fr)_180px_180px_180px]">
          <label className="relative block">
            <span className="sr-only">Search assignment questions</span>
            <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" aria-hidden="true" />
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search questions or notes…" className="field-control w-full pl-9" />
          </label>
          <select aria-label="Filter by assignment" value={assignmentFilter} onChange={(event) => setAssignmentFilter(event.target.value)} className="field-control">
            <option value="all">All assignments</option>{assignmentNames.map((name) => <option key={name} value={name}>{name}</option>)}
          </select>
          <select aria-label="Filter by topic" value={topicFilter} onChange={(event) => setTopicFilter(event.target.value)} className="field-control">
            <option value="all">All topics</option>{topicNames.map((name) => <option key={name} value={name}>{name}</option>)}
          </select>
          <select aria-label="Filter by solving status" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} className="field-control">
            <option value="all">All statuses</option><option value="not-started">Not started</option><option value="in-progress">In progress</option><option value="completed">Completed</option><option value="needs-revision">Needs revision</option>
          </select>
        </div>
        <p className="mt-3 text-xs text-muted">{filtered.length} of {assignments.length} questions · {completed} completed</p>
      </Card>

      {assignments.length === 0 ? (
        <EmptyState icon={ClipboardCheck} title="No assignments imported" description="Assignment questions will appear here after importing the workbook." />
      ) : filtered.length === 0 ? (
        <EmptyState icon={Search} title="No questions match these filters" description="Try a different search or clear one of the selected filters." />
      ) : (
        <div className="space-y-3">
          {filtered.map((question) => {
            const progress = getAssignmentProgress(workspace!, question)
            return (
              <Card key={question.id} className="p-4 sm:p-5">
                <div className="flex flex-col gap-3 md:flex-row md:items-start">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge className="bg-paper text-muted">{question.assignment}</Badge>
                      <Badge className="bg-paper text-muted">{question.questionNumber}</Badge>
                      {question.difficulty !== 'unspecified' && <Badge value={question.difficulty} />}
                      {question.questionType && <Badge className="bg-[#eff1fa] text-[#6672a0]">{question.questionType}</Badge>}
                    </div>
                    <h2 className="mt-3 whitespace-pre-wrap text-sm font-medium leading-6 text-ink">{question.question}</h2>
                    <p className="mt-2 text-xs text-muted">
                      {[question.unitNumber === null ? null : `Unit ${question.unitNumber}`, question.topic, question.marks !== null ? `${question.marks} marks` : question.marksLabel]
                        .filter(Boolean).join(' · ') || 'No additional metadata supplied'}
                    </p>
                    {question.sourceRemarks && <p className="mt-2 text-xs leading-5 text-muted">Workbook note: {question.sourceRemarks}</p>}
                  </div>
                  <div className="w-full md:w-44">
                    <StatusSelect
                      status={progress.status}
                      label={`Solving status for ${question.assignment} ${question.questionNumber}`}
                      onChange={(status: TopicStatus) => void updateQuestion(question.id, { status })}
                    />
                  </div>
                </div>
                <div className="mt-4 grid gap-3 border-t border-line pt-4 md:grid-cols-2">
                  <label className="text-[11px] font-medium text-muted">
                    Solution / reference
                    <textarea aria-label={`Solution for ${question.assignment} ${question.questionNumber}`} defaultValue={progress.solution} onBlur={(event) => void updateQuestion(question.id, { solution: event.target.value })} rows={3} placeholder="Add your solution or reference…" className="field-control mt-1 w-full resize-y" />
                  </label>
                  <label className="text-[11px] font-medium text-muted">
                    Personal notes
                    <textarea aria-label={`Notes for ${question.assignment} ${question.questionNumber}`} defaultValue={progress.notes} onBlur={(event) => void updateQuestion(question.id, { notes: event.target.value })} rows={3} placeholder="Add notes or mistakes to revisit…" className="field-control mt-1 w-full resize-y" />
                  </label>
                </div>
              </Card>
            )
          })}
        </div>
      )}
    </>
  )
}
