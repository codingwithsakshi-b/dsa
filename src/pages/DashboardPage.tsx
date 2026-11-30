import {
  ArrowRight,
  BookOpenCheck,
  CalendarDays,
  ChartNoAxesCombined,
  CheckCircle2,
  Clock3,
  FileSpreadsheet,
  ListTodo,
  Sparkles,
} from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { EmptyState } from '../components/EmptyState'
import { PageHeader } from '../components/PageHeader'
import { Badge } from '../components/ui/badge'
import { Card } from '../components/ui/card'
import { useWorkspace } from '../hooks/useWorkspace'
import { calculateDashboardStats } from '../utils/dashboardStats'
import { formatDate, localDateKey } from '../utils/format'

const quickLinks = [
  { title: 'Review your syllabus', description: 'Browse topics and their status', to: '/syllabus', icon: BookOpenCheck },
  { title: 'Plan a study session', description: 'Organize your time', to: '/planner', icon: CalendarDays },
  { title: 'Practice questions', description: 'Continue with a focused set', to: '/practice', icon: ListTodo },
  { title: 'Explore concepts', description: 'Open your algorithm library', to: '/algorithms', icon: Sparkles },
]

export function DashboardPage() {
  const { workspace } = useWorkspace()
  const [todayKey] = useState(() => localDateKey(new Date()))
  const stats = workspace ? calculateDashboardStats(workspace) : null
  const todayTasks = (workspace?.studyTasks ?? []).filter((task) => task.date === todayKey)
  const plannedMinutes = todayTasks.reduce((total, task) => total + task.plannedMinutes, 0)
  const overdue = (stats?.upcomingRevisions ?? []).filter((revision) => revision.date < todayKey)
  const upcoming = (stats?.upcomingRevisions ?? []).filter((revision) => revision.date >= todayKey).slice(0, 5)
  const preparationPercent = stats?.totalTopics ? stats.completionPercent : null

  const metrics = [
    { label: 'Topics completed', value: stats?.completedTopics ?? 0, icon: CheckCircle2, color: 'text-emerald-700 bg-emerald-50' },
    { label: 'In progress', value: stats?.inProgressTopics ?? 0, icon: Clock3, color: 'text-amber-700 bg-amber-50' },
    { label: 'Pending topics', value: stats?.pendingTopics ?? 0, icon: ListTodo, color: 'text-slate-600 bg-slate-100' },
    { label: 'Total syllabus topics', value: stats?.totalTopics ?? 0, icon: BookOpenCheck, color: 'text-teal bg-mint' },
  ]

  return (
    <>
      <PageHeader
        eyebrow="Your study space"
        title="A clear view of your preparation."
        description="Preparation statistics are calculated from your imported workbook and saved progress."
        action={
          <Link to="/settings" className="inline-flex min-h-10 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-teal px-4 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-teal-dark">
            <FileSpreadsheet size={16} aria-hidden="true" />
            {workspace?.importMetadata ? 'Manage workbook' : 'Import workbook'}
          </Link>
        }
      />

      {!workspace?.importMetadata && (
        <Card className="relative mb-6 overflow-hidden border-[#dcece5] bg-[#edf6f1] p-5 sm:p-7">
          <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="max-w-2xl">
              <Badge className="bg-white text-teal-dark">Ready for your data</Badge>
              <h2 className="mt-4 text-xl font-semibold tracking-[-0.03em] text-ink sm:text-2xl">Import your preparation workbook</h2>
              <p className="mt-2 max-w-xl text-sm leading-6 text-muted">
                Dashboard values stay empty until your own Excel workbook is explicitly imported. No syllabus or study progress is assumed.
              </p>
            </div>
            <Link to="/settings" className="inline-flex min-h-10 shrink-0 items-center justify-center gap-2 rounded-xl border border-line bg-white px-4 text-sm font-semibold text-ink transition-colors hover:bg-paper">
              Open data settings <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </div>
        </Card>
      )}

      {workspace?.sourceDashboardRows.length ? (
        <Card className="mb-6 p-4 sm:p-5">
          <details>
            <summary className="cursor-pointer text-sm font-semibold text-ink">
              Source workbook dashboard · {workspace.sourceDashboardRows.length} non-empty rows
            </summary>
            <p className="mt-2 text-xs leading-5 text-muted">
              These are the original worksheet labels and notes. No formulas were present; all progress values above are recalculated from imported records.
            </p>
            <ul className="mt-3 space-y-2 border-t border-line pt-3">
              {workspace.sourceDashboardRows.map((row) => (
                <li key={row.rowNumber} className="grid gap-1 text-xs sm:grid-cols-[60px_1fr]">
                  <span className="text-muted">Row {row.rowNumber}</span>
                  <span className="whitespace-pre-wrap leading-5 text-ink">
                    {row.cells.map((cell) => `${cell.address}: ${cell.value ?? ''}${cell.formula ? ` (${cell.formula})` : ''}`).join(' · ')}
                  </span>
                </li>
              ))}
            </ul>
          </details>
        </Card>
      ) : null}

      <Card className="mb-6 p-5 sm:px-6 sm:py-5">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-semibold text-ink">Overall preparation</h2>
            <p className="mt-1 text-xs text-muted">
              {preparationPercent === null
                ? 'Import a syllabus to calculate topic completion.'
                : `${stats?.completedTopics} of ${stats?.totalTopics} topics completed`}
            </p>
          </div>
          <span className="text-xl font-semibold tracking-tight text-teal">{preparationPercent === null ? '—' : `${preparationPercent}%`}</span>
        </div>
        <div
          className={`mt-4 h-2 overflow-hidden rounded-full ${preparationPercent === null ? 'bg-paper' : 'bg-[#e6f0eb]'}`}
          role="progressbar"
          aria-label="Overall preparation progress"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={preparationPercent ?? undefined}
          aria-valuetext={preparationPercent === null ? 'No syllabus imported' : `${preparationPercent}% complete`}
        >
          {preparationPercent !== null && <div className="h-full rounded-full bg-teal transition-[width] duration-300" style={{ width: `${preparationPercent}%` }} />}
        </div>
      </Card>

      <div className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {metrics.map(({ label, value, icon: Icon, color }) => (
          <Card key={label} className="flex items-center gap-3.5 p-4 sm:p-5">
            <span className={`grid size-10 shrink-0 place-items-center rounded-xl ${color}`}><Icon size={18} strokeWidth={1.8} aria-hidden="true" /></span>
            <div className="min-w-0">
              <p className="text-[11px] font-medium text-muted">{label}</p>
              <p className="mt-0.5 text-xl font-semibold tracking-tight text-ink">{value}</p>
            </div>
          </Card>
        ))}
      </div>

      <div className="mb-5 grid gap-5 xl:grid-cols-[1.4fr_1fr]">
        <Card className="p-5 sm:p-6">
          <div className="mb-4 flex items-start justify-between">
            <div>
              <h2 className="text-sm font-semibold text-ink">Unit-wise progress</h2>
              <p className="mt-1 text-xs text-muted">Topic states from your imported syllabus</p>
            </div>
            <span className="rounded-lg bg-paper p-2 text-muted"><BookOpenCheck size={16} aria-hidden="true" /></span>
          </div>
          {stats?.unitProgress.length ? (
            <div className="h-[280px] w-full" aria-label="Stacked bar chart showing topic status by unit">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stats.unitProgress} margin={{ top: 8, right: 4, bottom: 4, left: -20 }}>
                  <CartesianGrid stroke="#edf2ef" vertical={false} />
                  <XAxis dataKey="unit" axisLine={false} tickLine={false} tick={{ fill: '#81908c', fontSize: 11 }} />
                  <YAxis allowDecimals={false} axisLine={false} tickLine={false} tick={{ fill: '#81908c', fontSize: 11 }} />
                  <Tooltip cursor={{ fill: '#f5f8f6' }} />
                  <Bar dataKey="completed" name="Completed" stackId="topics" fill="#258a7c" />
                  <Bar dataKey="inProgress" name="In progress" stackId="topics" fill="#edb65f" />
                  <Bar dataKey="needsRevision" name="Needs revision" stackId="topics" fill="#d77e7e" />
                  <Bar dataKey="pending" name="Pending" stackId="topics" fill="#dcebe5" radius={[5, 5, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <EmptyState icon={ChartNoAxesCombined} title="No syllabus data yet" description="Import your workbook to build a unit-wise chart from actual topics." compact />
          )}
        </Card>

        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-1">
          <Card className="p-5 sm:p-6">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold text-ink">Today’s study target</h2>
                <p className="mt-1 text-xs text-muted">Based on tasks scheduled for today</p>
              </div>
              <span className="rounded-lg bg-mint p-2 text-teal"><Clock3 size={16} aria-hidden="true" /></span>
            </div>
            {todayTasks.length ? (
              <div>
                <p className="text-3xl font-semibold tracking-tight text-ink">{Math.floor(plannedMinutes / 60)}h {plannedMinutes % 60}m</p>
                <p className="mt-1 text-xs text-muted">{todayTasks.filter((task) => task.completed).length} of {todayTasks.length} planned tasks complete</p>
              </div>
            ) : (
              <div className="rounded-xl bg-paper p-4">
                <p className="text-sm font-medium text-ink">No study plan for today</p>
                <Link to="/planner" className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-teal hover:text-teal-dark">Open study planner <ArrowRight size={13} aria-hidden="true" /></Link>
              </div>
            )}
          </Card>

          <Card className="p-5 sm:p-6">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold text-ink">Revision schedule</h2>
                <p className="mt-1 text-xs text-muted">{stats?.completedRevisions ?? 0} completed of {stats?.totalRevisions ?? 0} scheduled</p>
              </div>
              <span className="rounded-lg bg-[#f2effb] p-2 text-[#7661a8]"><BookOpenCheck size={16} aria-hidden="true" /></span>
            </div>
            {overdue.length > 0 && (
              <Link to="/revisions" className="mb-3 block rounded-xl bg-rose-50 p-3 text-xs font-medium text-rose-800">
                {overdue.length} overdue revision{overdue.length === 1 ? '' : 's'} need attention
              </Link>
            )}
            {upcoming.length ? (
              <ul className="space-y-3">
                {upcoming.map((item) => (
                  <li key={`${item.revision.id}-${item.stage}`} className="flex items-center justify-between gap-3 border-b border-line pb-3 last:border-0 last:pb-0">
                    <span className="min-w-0 truncate text-sm font-medium text-ink">{item.topic?.subtopic ?? item.revision.topicName} <span className="text-xs font-normal text-muted">· R{item.stage}</span></span>
                    <span className="shrink-0 text-xs text-muted">{formatDate(item.date)}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="rounded-xl bg-paper p-4 text-xs leading-5 text-muted">
                No revision dates scheduled. Add dates in the Revision Center to see upcoming reminders here.
              </p>
            )}
          </Card>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-[1.2fr_0.8fr]">
        <Card className="p-5 sm:p-6">
          <div className="mb-4 flex items-center justify-between">
            <div><h2 className="text-sm font-semibold text-ink">Quick actions</h2><p className="mt-1 text-xs text-muted">Jump back into your workflow</p></div>
            <Sparkles size={16} className="text-teal" aria-hidden="true" />
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            {quickLinks.map(({ title, description, to, icon: Icon }) => (
              <Link key={to} to={to} className="group flex items-center gap-3 rounded-xl border border-line p-3 transition-colors hover:border-[#c5ded5] hover:bg-paper">
                <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-mint text-teal"><Icon size={17} aria-hidden="true" /></span>
                <span className="min-w-0 flex-1"><span className="block truncate text-xs font-semibold text-ink">{title}</span><span className="mt-0.5 block truncate text-[11px] text-muted">{description}</span></span>
                <ArrowRight size={14} className="shrink-0 text-muted transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
              </Link>
            ))}
          </div>
        </Card>

        <Card className="p-5 sm:p-6">
          <div className="mb-4 flex items-center justify-between">
            <div><h2 className="text-sm font-semibold text-ink">Assignment completion</h2><p className="mt-1 text-xs text-muted">Solved questions in the assignment tracker</p></div>
            <CheckCircle2 size={16} className="text-teal" aria-hidden="true" />
          </div>
          {stats?.totalAssignments ? (
            <>
              <p className="text-3xl font-semibold tracking-tight text-ink">{stats.completedAssignments}<span className="text-base font-medium text-muted"> / {stats.totalAssignments}</span></p>
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-paper">
                <div className="h-full rounded-full bg-teal transition-[width]" style={{ width: `${Math.round((stats.completedAssignments / stats.totalAssignments) * 100)}%` }} />
              </div>
              <Link to="/assignments" className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-teal hover:text-teal-dark">Open assignments <ArrowRight size={13} aria-hidden="true" /></Link>
            </>
          ) : (
            <EmptyState icon={ListTodo} title="No assignments imported" description="Assignment statistics will appear here after workbook import." compact />
          )}
        </Card>
      </div>
      {workspace?.importMetadata && (
        <p className="mt-5 text-[11px] text-muted">
          Source workbook: {workspace.importMetadata.fileName} · explicitly imported {new Date(workspace.importMetadata.importedAt).toLocaleDateString()}
        </p>
      )}
    </>
  )
}
