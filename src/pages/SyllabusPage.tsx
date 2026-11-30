import { BookOpenCheck, ChevronDown, Search } from 'lucide-react'
import { useMemo, useState } from 'react'
import { EmptyState } from '../components/EmptyState'
import { PageHeader } from '../components/PageHeader'
import { Badge } from '../components/ui/badge'
import { Card } from '../components/ui/card'
import { topicStatusOptions } from '../data/topicStatuses'
import { useWorkspace } from '../hooks/useWorkspace'
import { useWorkspaceMutation } from '../hooks/useWorkspaceMutation'
import type { Topic, TopicProgress, TopicStatus } from '../types/domain'
import { getTopicProgress } from '../utils/progress'

export function SyllabusPage() {
  const { workspace } = useWorkspace()
  const { commit, saving, error } = useWorkspaceMutation()
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [priorityFilter, setPriorityFilter] = useState('all')

  const priorityOptions = useMemo(
    () => [...new Set(workspace?.topics.map((topic) => topic.importance).filter((value): value is string => Boolean(value)))].sort(),
    [workspace?.topics],
  )

  const filteredTopics = useMemo(() => {
    const search = query.trim().toLowerCase()
    return (workspace?.topics ?? []).filter((topic) => {
      const progress = getTopicProgress(workspace!, topic)
      const matchesSearch = !search || [topic.topic, topic.subtopic, topic.unitName, topic.assignmentReference, progress.notes]
        .some((value) => value?.toLowerCase().includes(search))
      const matchesStatus = statusFilter === 'all'
        || (statusFilter === 'marked' ? progress.markedForRevision : progress.status === statusFilter)
      const matchesPriority = priorityFilter === 'all' || topic.importance === priorityFilter
      return matchesSearch && matchesStatus && matchesPriority
    })
  }, [workspace, query, statusFilter, priorityFilter])

  const groupedTopics = useMemo(() => {
    const groups = new Map<string, { label: string; topics: Topic[] }>()
    for (const topic of filteredTopics) {
      const label = topic.unitName || (topic.unitNumber === null ? 'Unit not specified' : `Unit ${topic.unitNumber}`)
      const key = `${topic.unitNumber ?? ''}|${label}`
      const group = groups.get(key) ?? { label, topics: [] }
      group.topics.push(topic)
      groups.set(key, group)
    }
    return [...groups.values()]
  }, [filteredTopics])

  async function updateTopic(topic: Topic, patch: Partial<TopicProgress>) {
    await commit((current) => ({
      ...current,
      progress: {
        ...current.progress,
        topics: {
          ...current.progress.topics,
          [topic.id]: { ...getTopicProgress(current, topic), ...patch },
        },
      },
    }))
  }

  const imported = (workspace?.topics.length ?? 0) > 0

  return (
    <>
      <PageHeader eyebrow="Course map" title="Syllabus tracker" description="Every topic from your imported workbook, with your own status, confidence and revision notes." />
      {error && <p className="mb-4 rounded-xl bg-rose-50 p-3 text-xs text-rose-700" role="alert">{error}</p>}
      {saving && <p className="mb-4 text-xs text-muted" role="status">Saving your changes…</p>}

      <Card className="mb-5 p-4 sm:p-5">
        <div className="grid gap-3 md:grid-cols-[minmax(220px,1fr)_180px_180px]">
          <label className="relative block">
            <span className="sr-only">Search topics</span>
            <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" aria-hidden="true" />
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search topic, subtopic or notes…" className="field-control w-full pl-9" />
          </label>
          <label className="text-xs font-medium text-muted">
            <span className="sr-only">Filter by status</span>
            <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} className="field-control w-full">
              <option value="all">All statuses</option>
              {topicStatusOptions.map((status) => <option key={status.value} value={status.value}>{status.label}</option>)}
              <option value="marked">Marked for revision</option>
            </select>
          </label>
          <label className="text-xs font-medium text-muted">
            <span className="sr-only">Filter by importance</span>
            <select value={priorityFilter} onChange={(event) => setPriorityFilter(event.target.value)} className="field-control w-full">
              <option value="all">All priorities</option>
              {priorityOptions.map((priority) => <option key={priority} value={priority}>{priority}</option>)}
            </select>
          </label>
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
          <span>{filteredTopics.length} of {workspace?.topics.length ?? 0} topics</span>
          <span>Status and confidence changes are saved in this browser.</span>
        </div>
      </Card>

      {!imported ? (
        <EmptyState
          icon={BookOpenCheck}
          title="Import your syllabus to get started"
          description="The syllabus tracker displays workbook records only. Import your Excel file from Settings; no topics are made up here."
          actionLabel="Open workbook settings"
          actionTo="/settings"
        />
      ) : groupedTopics.length === 0 ? (
        <EmptyState icon={Search} title="No topics match these filters" description="Try a different search or clear one of the selected filters." />
      ) : (
        <div className="space-y-4">
          {groupedTopics.map(({ label, topics }) => {
            const completed = topics.filter((topic) => getTopicProgress(workspace!, topic).status === 'completed').length
            return (
              <details key={label} open className="group rounded-2xl border border-line bg-white shadow-[0_2px_12px_rgba(27,59,50,0.035)]">
                <summary className="flex cursor-pointer list-none flex-wrap items-center gap-3 px-4 py-4 sm:px-5">
                  <span className="grid size-9 place-items-center rounded-xl bg-mint text-teal"><BookOpenCheck size={17} aria-hidden="true" /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold text-ink">{label}</span>
                    <span className="mt-0.5 block text-xs text-muted">{completed} of {topics.length} completed</span>
                  </span>
                  <Badge className="bg-paper text-muted">{topics.length} topics</Badge>
                  <ChevronDown size={16} className="text-muted transition-transform group-open:rotate-180" aria-hidden="true" />
                </summary>
                <div className="space-y-3 border-t border-line p-3 sm:p-4">
                  {topics.map((topic) => (
                    <TopicEditor key={topic.id} topic={topic} progress={getTopicProgress(workspace!, topic)} updateTopic={updateTopic} />
                  ))}
                </div>
              </details>
            )
          })}
        </div>
      )}
    </>
  )
}

function TopicEditor({
  topic,
  progress,
  updateTopic,
}: {
  topic: Topic
  progress: TopicProgress
  updateTopic: (topic: Topic, patch: Partial<TopicProgress>) => Promise<void>
}) {
  return (
    <article className="rounded-xl border border-line bg-white p-3.5 sm:p-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-sm font-semibold text-ink">{topic.subtopic}</h3>
            {topic.importance && <Badge className="bg-mint text-teal-dark">{topic.importance}</Badge>}
            <Badge value={progress.status} />
          </div>
          {topic.topic && <p className="mt-1 text-xs text-muted">{topic.topic}</p>}
          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-muted">
            {topic.estimatedStudyHours !== null && <span>Estimated: {topic.estimatedStudyHours} h</span>}
            {topic.assignmentReference && <span>Assignment: {topic.assignmentReference}</span>}
            {topic.recommendedVideo && <span className="max-w-full truncate">Suggested resource: {topic.recommendedVideo}</span>}
          </div>
        </div>
        <div className="grid gap-2 sm:grid-cols-2 lg:w-[360px]">
          <label className="text-[11px] font-medium text-muted">
            <span className="sr-only">Status for {topic.subtopic}</span>
            <select aria-label={`Status for ${topic.subtopic}`} value={progress.status} onChange={(event) => void updateTopic(topic, { status: event.target.value as TopicStatus })} className="field-control w-full">
              {topicStatusOptions.map((status) => <option key={status.value} value={status.value}>{status.label}</option>)}
            </select>
          </label>
          <label className="text-[11px] font-medium text-muted">
            <span className="sr-only">Confidence for {topic.subtopic}</span>
            <select aria-label={`Confidence for ${topic.subtopic}`} value={progress.confidence ?? ''} onChange={(event) => void updateTopic(topic, { confidence: event.target.value ? Number(event.target.value) : null })} className="field-control w-full">
              <option value="">Confidence not rated</option>
              {[1, 2, 3, 4, 5].map((rating) => <option key={rating} value={rating}>{rating} / 5 confidence</option>)}
            </select>
          </label>
        </div>
      </div>
      <div className="mt-3 grid gap-3 lg:grid-cols-[1fr_auto]">
        <label className="text-[11px] font-medium text-muted">
          <span className="sr-only">Personal notes for {topic.subtopic}</span>
          <textarea aria-label={`Personal notes for ${topic.subtopic}`} defaultValue={progress.notes} onBlur={(event) => void updateTopic(topic, { notes: event.target.value })} placeholder="Add your personal notes…" rows={2} className="field-control w-full resize-y" />
        </label>
        <div className="flex flex-wrap items-end gap-3">
          <label className="block min-w-36 text-[11px] font-medium text-muted">
            Completion date
            <input aria-label={`Completion date for ${topic.subtopic}`} type="date" value={progress.completionDate ?? ''} onChange={(event) => void updateTopic(topic, { completionDate: event.target.value || null })} className="field-control mt-1 w-full" />
          </label>
          <label className="mb-2 inline-flex items-center gap-2 text-xs font-medium text-ink">
            <input type="checkbox" checked={progress.markedForRevision} onChange={(event) => void updateTopic(topic, { markedForRevision: event.target.checked })} className="size-4 rounded border-line accent-teal" />
            Mark for revision
          </label>
        </div>
      </div>
    </article>
  )
}
