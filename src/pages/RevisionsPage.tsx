import { AlertCircle, CalendarClock, ChevronDown, Search } from 'lucide-react'
import { useMemo, useState } from 'react'
import { EmptyState } from '../components/EmptyState'
import { PageHeader } from '../components/PageHeader'
import { Badge } from '../components/ui/badge'
import { Card } from '../components/ui/card'
import { useWorkspace } from '../hooks/useWorkspace'
import { useWorkspaceMutation } from '../hooks/useWorkspaceMutation'
import type { RevisionProgress, RevisionSource, RevisionStage } from '../types/domain'
import { getWeakTopics } from '../utils/dashboardStats'
import { formatDate, localDateKey } from '../utils/format'
import { getRevisionProgress, getTopicProgress } from '../utils/progress'

const emptyRevisions: RevisionSource[] = []
const stages: { stage: RevisionStage; key: 'firstRevisionDate' | 'secondRevisionDate' | 'thirdRevisionDate'; label: string }[] = [
  { stage: 1, key: 'firstRevisionDate', label: 'First revision' },
  { stage: 2, key: 'secondRevisionDate', label: 'Second revision' },
  { stage: 3, key: 'thirdRevisionDate', label: 'Third revision' },
]

export function RevisionsPage() {
  const { workspace } = useWorkspace()
  const { commit, saving, error } = useWorkspaceMutation()
  const [query, setQuery] = useState('')
  const [scheduleFilter, setScheduleFilter] = useState('all')
  const [today] = useState(() => localDateKey(new Date()))
  const revisions = workspace?.revisions ?? emptyRevisions
  const weakTopics = workspace ? getWeakTopics(workspace) : []

  const filtered = useMemo(() => revisions.filter((revision) => {
    const progress = getRevisionProgress(workspace!, revision)
    const topic = workspace?.topics.find((item) => item.id === revision.topicId)
    const search = query.trim().toLowerCase()
    const matchesSearch = !search || [revision.topicName, topic?.topic, topic?.unitName, progress.weakAreas]
      .some((value) => value?.toLowerCase().includes(search))
    const outstandingDates = stages.map(({ stage, key }) => ({ stage, date: progress[key] }))
      .filter((item) => item.date && !progress.completedStages.includes(item.stage))
    const matchesSchedule = scheduleFilter === 'all'
      || (scheduleFilter === 'unscheduled' && !stages.some(({ key }) => progress[key]))
      || (scheduleFilter === 'overdue' && outstandingDates.some((item) => item.date! < today))
      || (scheduleFilter === 'upcoming' && outstandingDates.some((item) => item.date! >= today))
      || (scheduleFilter === 'weak' && Boolean(topic && getTopicProgress(workspace!, topic).confidence !== null && getTopicProgress(workspace!, topic).confidence! <= 2))
    return matchesSearch && matchesSchedule
  }), [revisions, workspace, query, scheduleFilter, today])

  async function updateRevision(revision: RevisionSource, patch: Partial<RevisionProgress>) {
    await commit((current) => ({
      ...current,
      progress: {
        ...current.progress,
        revisions: {
          ...current.progress.revisions,
          [revision.id]: { ...getRevisionProgress(current, revision), ...patch },
        },
      },
    }))
  }

  async function updateConfidence(revision: RevisionSource, confidence: number | null) {
    if (!revision.topicId) return
    await commit((current) => {
      const topic = current.topics.find((item) => item.id === revision.topicId)
      if (!topic) throw new Error('The linked syllabus topic could not be found.')
      return {
        ...current,
        progress: {
          ...current.progress,
          topics: {
            ...current.progress.topics,
            [topic.id]: { ...getTopicProgress(current, topic), confidence },
          },
        },
      }
    })
  }

  return (
    <>
      <PageHeader eyebrow="Spaced learning" title="Revision center" description="Schedule revisions from your workbook, reschedule dates and flag topics that need extra attention." />
      {error && <p className="mb-4 rounded-xl bg-rose-50 p-3 text-xs text-rose-700" role="alert">{error}</p>}
      {saving && <p className="mb-4 text-xs text-muted" role="status">Saving your changes…</p>}

      <div className="mb-5 grid gap-3 sm:grid-cols-2">
        <Card className="flex items-center gap-3 p-4">
          <span className="grid size-10 place-items-center rounded-xl bg-rose-50 text-rose-700"><AlertCircle size={18} aria-hidden="true" /></span>
          <div><p className="text-xs text-muted">Weak topics (confidence 1–2)</p><p className="text-xl font-semibold text-ink">{weakTopics.length}</p></div>
        </Card>
        <Card className="flex items-center gap-3 p-4">
          <span className="grid size-10 place-items-center rounded-xl bg-mint text-teal"><CalendarClock size={18} aria-hidden="true" /></span>
          <div><p className="text-xs text-muted">Revision topics</p><p className="text-xl font-semibold text-ink">{revisions.length}</p></div>
        </Card>
      </div>

      <Card className="mb-5 p-4 sm:p-5">
        <div className="grid gap-3 sm:grid-cols-[minmax(240px,1fr)_220px]">
          <label className="relative block">
            <span className="sr-only">Search revision topics</span>
            <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" aria-hidden="true" />
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search topics or weak areas…" className="field-control w-full pl-9" />
          </label>
          <select aria-label="Filter revision schedule" value={scheduleFilter} onChange={(event) => setScheduleFilter(event.target.value)} className="field-control">
            <option value="all">All topics</option><option value="upcoming">Upcoming revisions</option><option value="overdue">Overdue revisions</option><option value="unscheduled">Unscheduled</option><option value="weak">Weak topics</option>
          </select>
        </div>
        <p className="mt-3 text-xs text-muted">{filtered.length} of {revisions.length} revision topics</p>
      </Card>

      {revisions.length === 0 ? (
        <EmptyState icon={CalendarClock} title="No revision records imported" description="Revision topics and their source cadence are read from the workbook." />
      ) : filtered.length === 0 ? (
        <EmptyState icon={Search} title="No revision topics match this filter" description="Try another schedule filter or search term." />
      ) : (
        <div className="space-y-3">
          {filtered.map((revision) => {
            const progress = getRevisionProgress(workspace!, revision)
            const topic = workspace?.topics.find((item) => item.id === revision.topicId) ?? null
            const topicProgress = topic ? getTopicProgress(workspace!, topic) : null
            const overdue = stages.some(({ stage, key }) => progress[key] && progress[key]! < today && !progress.completedStages.includes(stage))
            const upcoming = stages.some(({ stage, key }) => progress[key] && progress[key]! >= today && !progress.completedStages.includes(stage))
            const badge = overdue ? 'Overdue' : upcoming ? 'Scheduled' : progress.completedStages.length ? 'In progress' : 'Unscheduled'
            return (
              <details key={revision.id} className="group rounded-2xl border border-line bg-white shadow-[0_2px_12px_rgba(27,59,50,0.035)]">
                <summary className="flex cursor-pointer list-none flex-wrap items-center gap-3 p-4 sm:px-5">
                  <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-mint text-teal"><CalendarClock size={17} aria-hidden="true" /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold text-ink">{topic?.subtopic ?? revision.topicName}</span>
                    <span className="mt-0.5 block truncate text-xs text-muted">{topic?.unitName || (topic?.unitNumber ? `Unit ${topic.unitNumber}` : '')} {revision.suggestedCadence ? `· ${revision.suggestedCadence}` : ''}</span>
                  </span>
                  <Badge className={overdue ? 'bg-rose-50 text-rose-700' : upcoming ? 'bg-mint text-teal-dark' : 'bg-paper text-muted'}>{badge}</Badge>
                  <span className="text-xs text-muted">{progress.completedStages.length}/3 done</span>
                  <ChevronDown size={16} className="text-muted transition-transform group-open:rotate-180" aria-hidden="true" />
                </summary>
                <RevisionEditor
                  revision={revision}
                  progress={progress}
                  confidence={topicProgress?.confidence ?? null}
                  topicName={topic?.subtopic ?? revision.topicName}
                  updateRevision={updateRevision}
                  updateConfidence={updateConfidence}
                />
              </details>
            )
          })}
        </div>
      )}
    </>
  )
}

function RevisionEditor({
  revision,
  progress,
  confidence,
  topicName,
  updateRevision,
  updateConfidence,
}: {
  revision: RevisionSource
  progress: RevisionProgress
  confidence: number | null
  topicName: string
  updateRevision: (revision: RevisionSource, patch: Partial<RevisionProgress>) => Promise<void>
  updateConfidence: (revision: RevisionSource, confidence: number | null) => Promise<void>
}) {
  return (
    <div className="grid gap-4 border-t border-line p-4 sm:p-5 lg:grid-cols-[1fr_260px]">
      <div>
        <label className="block max-w-xs text-[11px] font-medium text-muted">
          First study date
          <input type="date" aria-label={`First study date for ${topicName}`} value={progress.firstStudyDate ?? ''} onChange={(event) => void updateRevision(revision, { firstStudyDate: event.target.value || null })} className="field-control mt-1 w-full" />
        </label>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {stages.map(({ stage, key, label }) => (
            <div key={stage} className="rounded-xl border border-line p-3">
              <label className="block text-[11px] font-semibold text-ink">{label}</label>
              <input type="date" aria-label={`${label} date for ${topicName}`} value={progress[key] ?? ''} onChange={(event) => void updateRevision(revision, { [key]: event.target.value || null })} className="field-control mt-2 w-full" />
              <label className="mt-3 inline-flex items-center gap-2 text-xs text-muted">
                <input type="checkbox" checked={progress.completedStages.includes(stage)} onChange={(event) => {
                  const completedStages = event.target.checked
                    ? [...new Set([...progress.completedStages, stage])].sort()
                    : progress.completedStages.filter((item) => item !== stage)
                  void updateRevision(revision, { completedStages })
                }} className="size-4 rounded border-line accent-teal" />
                Revision complete
              </label>
            </div>
          ))}
        </div>
      </div>
      <div className="space-y-3">
        <label className="block text-[11px] font-medium text-muted">
          Confidence
          <select aria-label={`Confidence for ${topicName}`} value={confidence ?? ''} onChange={(event) => void updateConfidence(revision, event.target.value ? Number(event.target.value) : null)} className="field-control mt-1 w-full">
            <option value="">Not rated</option>{[1, 2, 3, 4, 5].map((value) => <option key={value} value={value}>{value} / 5</option>)}
          </select>
        </label>
        <label className="block text-[11px] font-medium text-muted">
          Weak areas
          <textarea aria-label={`Weak areas for ${topicName}`} defaultValue={progress.weakAreas} onBlur={(event) => void updateRevision(revision, { weakAreas: event.target.value })} rows={4} placeholder="What should you focus on in the next revision?" className="field-control mt-1 w-full resize-y" />
        </label>
        <p className="text-[11px] leading-5 text-muted">
          {revision.suggestedCadence
            ? `Workbook cadence: ${revision.suggestedCadence}`
            : 'No suggested cadence was supplied.'}
          {revision.firstStudyDate && <span className="block">Source first-study date: {formatDate(revision.firstStudyDate)}</span>}
        </p>
      </div>
    </div>
  )
}
