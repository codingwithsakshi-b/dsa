import { CalendarDays, ChevronLeft, ChevronRight, Clock3, Plus, Trash2 } from 'lucide-react'
import { useMemo, useState, type FormEvent } from 'react'
import { EmptyState } from '../components/EmptyState'
import { PageHeader } from '../components/PageHeader'
import { Button } from '../components/ui/button'
import { Card } from '../components/ui/card'
import { useWorkspace } from '../hooks/useWorkspace'
import { useWorkspaceMutation } from '../hooks/useWorkspaceMutation'
import type { StudyTask } from '../types/domain'
import { createId } from '../utils/id'
import { localDateKey } from '../utils/format'

export function PlannerPage() {
  const { workspace } = useWorkspace()
  const { commit, saving, error } = useWorkspaceMutation()
  const [today] = useState(() => localDateKey(new Date()))
  const [weekOffset, setWeekOffset] = useState(0)
  const [title, setTitle] = useState('')
  const [topicId, setTopicId] = useState('')
  const [date, setDate] = useState(today)
  const [minutes, setMinutes] = useState('30')
  const [formError, setFormError] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const tasks = workspace?.studyTasks ?? []
  const topics = workspace?.topics ?? []

  const days = useMemo(() => {
    const current = new Date(`${today}T00:00:00`)
    const mondayOffset = (current.getDay() + 6) % 7
    current.setDate(current.getDate() - mondayOffset + weekOffset * 7)
    return Array.from({ length: 7 }, (_, index) => {
      const day = new Date(current)
      day.setDate(current.getDate() + index)
      return {
        key: localDateKey(day),
        weekday: new Intl.DateTimeFormat(undefined, { weekday: 'short' }).format(day),
        dateLabel: new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' }).format(day),
      }
    })
  }, [today, weekOffset])

  const start = days[0]?.key
  const end = days[6]?.key
  const weekTasks = tasks.filter((task) => task.date >= start && task.date <= end)
  const completedThisWeek = weekTasks.filter((task) => task.completed).length
  const minutesThisWeek = weekTasks.reduce((total, task) => total + task.plannedMinutes, 0)

  async function addTask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFormError(null)
    setMessage(null)
    const plannedMinutes = Number(minutes)
    if (!title.trim()) {
      setFormError('Add a title for this study task.')
      return
    }
    if (!Number.isInteger(plannedMinutes) || plannedMinutes < 1 || plannedMinutes > 1440) {
      setFormError('Estimated duration must be from 1 to 1,440 minutes.')
      return
    }
    if (!date) {
      setFormError('Choose a date for this task.')
      return
    }
    const task: StudyTask = {
      id: createId('task'),
      title: title.trim(),
      topicId: topicId || null,
      date,
      plannedMinutes,
      completed: false,
    }
    const success = await commit((current) => ({ ...current, studyTasks: [...current.studyTasks, task] }))
    if (success) {
      setTitle('')
      setTopicId('')
      setMinutes('30')
      setMessage('Study task added to your planner.')
    }
  }

  async function toggleTask(task: StudyTask, completed: boolean) {
    await commit((current) => ({
      ...current,
      studyTasks: current.studyTasks.map((item) => item.id === task.id ? { ...item, completed } : item),
    }))
  }

  async function removeTask(task: StudyTask) {
    await commit((current) => ({ ...current, studyTasks: current.studyTasks.filter((item) => item.id !== task.id) }))
  }

  return (
    <>
      <PageHeader eyebrow="Time management" title="Study planner" description="Create your own dated study tasks and connect them to workbook topics." />
      {(error || formError) && <p className="mb-4 rounded-xl bg-rose-50 p-3 text-xs text-rose-700" role="alert">{error ?? formError}</p>}
      {message && <p className="mb-4 rounded-xl bg-emerald-50 p-3 text-xs text-emerald-800" role="status">{message}</p>}
      {saving && <p className="mb-4 text-xs text-muted" role="status">Saving your changes…</p>}

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.3fr)_minmax(300px,0.7fr)]">
        <Card className="p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="grid size-10 place-items-center rounded-xl bg-mint text-teal"><CalendarDays size={18} aria-hidden="true" /></span>
              <div><h2 className="text-sm font-semibold text-ink">Weekly study calendar</h2><p className="mt-1 text-xs text-muted">{weekTasks.length} tasks · {formatDuration(minutesThisWeek)} planned · {completedThisWeek} complete</p></div>
            </div>
            <div className="flex gap-2">
              <Button variant="secondary" size="icon" aria-label="Previous week" onClick={() => setWeekOffset((offset) => offset - 1)}><ChevronLeft size={16} aria-hidden="true" /></Button>
              <Button variant="secondary" size="sm" onClick={() => setWeekOffset(0)}>This week</Button>
              <Button variant="secondary" size="icon" aria-label="Next week" onClick={() => setWeekOffset((offset) => offset + 1)}><ChevronRight size={16} aria-hidden="true" /></Button>
            </div>
          </div>
          <div className="mt-4 grid gap-2 md:grid-cols-2 2xl:grid-cols-7">
            {days.map((day) => {
              const dayTasks = tasks.filter((task) => task.date === day.key)
              const isToday = today === day.key
              return (
                <section key={day.key} className={`min-h-32 rounded-xl border p-3 ${isToday ? 'border-teal/40 bg-mint/40' : 'border-line bg-white'}`}>
                  <header className="flex items-center justify-between gap-2">
                    <h3 className="text-xs font-semibold text-ink">{day.weekday} <span className="font-normal text-muted">{day.dateLabel}</span></h3>
                    {isToday && <span className="text-[9px] font-bold uppercase tracking-wide text-teal">Today</span>}
                  </header>
                  {dayTasks.length ? (
                    <ul className="mt-3 space-y-2">
                      {dayTasks.map((task) => (
                        <li key={task.id} className="rounded-lg bg-paper p-2">
                          <label className="flex items-start gap-2">
                            <input type="checkbox" checked={task.completed} onChange={(event) => void toggleTask(task, event.target.checked)} className="mt-0.5 size-3.5 shrink-0 rounded border-line accent-teal" aria-label={`Mark ${task.title} ${task.completed ? 'incomplete' : 'complete'}`} />
                            <span className={`min-w-0 flex-1 text-[11px] leading-4 ${task.completed ? 'text-muted line-through' : 'text-ink'}`}>{task.title}</span>
                          </label>
                          <div className="mt-1 flex items-center justify-between gap-1 pl-5 text-[10px] text-muted">
                            <span className="truncate">{task.topicId ? topics.find((topic) => topic.id === task.topicId)?.subtopic ?? 'Topic removed' : 'Personal task'} · {task.plannedMinutes}m</span>
                            <button type="button" aria-label={`Delete ${task.title}`} onClick={() => void removeTask(task)} className="rounded p-1 text-muted hover:bg-rose-50 hover:text-rose-700"><Trash2 size={12} aria-hidden="true" /></button>
                          </div>
                        </li>
                      ))}
                    </ul>
                  ) : <p className="mt-3 text-[10px] text-muted">No tasks</p>}
                </section>
              )
            })}
          </div>
          {tasks.length === 0 && (
            <div className="mt-4"><EmptyState icon={CalendarDays} title="Your plan starts here" description="Add a study task to create your own calendar. No schedule is pre-filled." compact /></div>
          )}
        </Card>

        <Card className="h-fit p-5">
          <div className="flex items-center gap-3">
            <span className="grid size-10 place-items-center rounded-xl bg-[#eff1fa] text-[#6672a0]"><Plus size={18} aria-hidden="true" /></span>
            <div><h2 className="text-sm font-semibold text-ink">Add a study task</h2><p className="mt-1 text-xs text-muted">Set a date and estimated duration.</p></div>
          </div>
          <form onSubmit={(event) => void addTask(event)} className="mt-5 space-y-3">
            <label className="block text-xs font-medium text-muted">
              Task title
              <input required maxLength={140} value={title} onChange={(event) => setTitle(event.target.value)} placeholder="e.g. Review a topic" className="field-control mt-1 w-full" />
            </label>
            <label className="block text-xs font-medium text-muted">
              Link a syllabus topic <span className="font-normal">(optional)</span>
              <select value={topicId} onChange={(event) => setTopicId(event.target.value)} className="field-control mt-1 w-full">
                <option value="">No linked topic</option>
                {topics.map((topic) => <option key={topic.id} value={topic.id}>{topic.unitName || `Unit ${topic.unitNumber ?? ''}`} · {topic.subtopic}</option>)}
              </select>
            </label>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block text-xs font-medium text-muted">
                Date
                <input required type="date" value={date} onChange={(event) => setDate(event.target.value)} className="field-control mt-1 w-full" />
              </label>
              <label className="block text-xs font-medium text-muted">
                Minutes
                <input required type="number" min={1} max={1440} step={1} value={minutes} onChange={(event) => setMinutes(event.target.value)} className="field-control mt-1 w-full" />
              </label>
            </div>
            <Button type="submit" className="w-full" disabled={saving}><Plus size={15} aria-hidden="true" />Add to planner</Button>
          </form>
          <div className="mt-4 flex items-center gap-2 rounded-xl bg-paper p-3 text-xs text-muted">
            <Clock3 size={15} className="shrink-0 text-teal" aria-hidden="true" />
            Changes are saved locally as you plan.
          </div>
        </Card>
      </div>
    </>
  )
}

function formatDuration(minutes: number): string {
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  return [hours ? `${hours}h` : '', rest ? `${rest}m` : ''].filter(Boolean).join(' ') || '0m'
}
