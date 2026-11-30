import {
  BookOpenCheck,
  CalendarDays,
  ChartNoAxesCombined,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Code2,
  House,
  Layers3,
  Settings,
  Video,
  X,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { NavLink } from 'react-router-dom'
import { cn } from '../utils/cn'

interface AppSidebarProps {
  collapsed: boolean
  mobileOpen: boolean
  onToggleCollapse: () => void
  onCloseMobile: () => void
}

const links: { label: string; to: string; icon: LucideIcon }[] = [
  { label: 'Dashboard', to: '/dashboard', icon: House },
  { label: 'Syllabus tracker', to: '/syllabus', icon: Layers3 },
  { label: 'YouTube learning hub', to: '/videos', icon: Video },
  { label: 'Assignment tracker', to: '/assignments', icon: ClipboardList },
  { label: 'Algorithms & concepts', to: '/algorithms', icon: Code2 },
  { label: 'Revision center', to: '/revisions', icon: BookOpenCheck },
  { label: 'Practice & mock tests', to: '/practice', icon: ChartNoAxesCombined },
  { label: 'Study planner', to: '/planner', icon: CalendarDays },
]

export function AppSidebar({
  collapsed,
  mobileOpen,
  onToggleCollapse,
  onCloseMobile,
}: AppSidebarProps) {
  return (
    <>
      {mobileOpen && (
        <button
          className="fixed inset-0 z-30 bg-ink/25 md:hidden"
          aria-label="Close navigation menu"
          onClick={onCloseMobile}
        />
      )}
      <aside
        className={cn(
          'sidebar-surface fixed inset-y-0 left-0 z-40 flex w-[264px] flex-col border-r border-line bg-white transition-[width,transform] duration-200 md:sticky md:top-0 md:h-screen md:translate-x-0',
          collapsed && 'md:w-[82px]',
          mobileOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0',
        )}
      >
        <div className={cn('flex h-[76px] items-center border-b border-line px-5', collapsed && 'md:justify-center md:px-0')}>
          <div className="grid size-9 shrink-0 place-items-center rounded-xl bg-teal text-white shadow-sm">
            <span className="text-sm font-bold tracking-tight">DS</span>
          </div>
          <div className={cn('ml-3 min-w-0 flex-1', collapsed && 'md:hidden')}>
            <p className="truncate text-sm font-bold tracking-[-0.02em] text-ink">DSA Prep Studio</p>
            <p className="mt-0.5 text-[10px] font-medium uppercase tracking-[0.12em] text-muted">Study workspace</p>
          </div>
          <button
            className="grid size-8 place-items-center rounded-lg text-muted hover:bg-paper md:hidden"
            aria-label="Close navigation"
            onClick={onCloseMobile}
          >
            <X size={18} />
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-5" aria-label="Main navigation">
          <p className={cn('mb-3 px-3 text-[10px] font-bold uppercase tracking-[0.15em] text-muted/80', collapsed && 'md:hidden')}>
            Workspace
          </p>
          {links.map(({ label, to, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              title={collapsed ? label : undefined}
              onClick={onCloseMobile}
              className={({ isActive }) =>
                cn(
                  'group flex min-h-11 items-center gap-3 rounded-xl px-3 text-[13px] font-medium text-muted transition-colors hover:bg-paper hover:text-ink',
                  isActive && 'nav-active bg-mint font-semibold text-teal-dark',
                  collapsed && 'md:justify-center md:px-0',
                )
              }
            >
              <Icon size={18} strokeWidth={1.8} aria-hidden="true" />
              <span className={cn('truncate', collapsed && 'md:hidden')}>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="border-t border-line p-3">
          <NavLink
            to="/settings"
            title={collapsed ? 'Settings' : undefined}
            onClick={onCloseMobile}
            className={({ isActive }) =>
              cn(
                'flex min-h-11 items-center gap-3 rounded-xl px-3 text-[13px] font-medium text-muted transition-colors hover:bg-paper hover:text-ink',
                isActive && 'nav-active bg-mint font-semibold text-teal-dark',
                collapsed && 'md:justify-center md:px-0',
              )
            }
          >
            <Settings size={18} strokeWidth={1.8} aria-hidden="true" />
            <span className={cn(collapsed && 'md:hidden')}>Settings</span>
          </NavLink>
          <div className={cn('mt-3 flex items-center gap-3 rounded-xl bg-paper p-2.5', collapsed && 'md:justify-center md:bg-transparent md:px-0')}>
            <div className="grid size-8 shrink-0 place-items-center rounded-full bg-[#dbece6] text-xs font-bold text-teal-dark">
              S
            </div>
            <div className={cn('min-w-0 flex-1', collapsed && 'md:hidden')}>
              <p className="truncate text-xs font-semibold text-ink">Study space</p>
              <p className="mt-0.5 truncate text-[10px] text-muted">Local profile</p>
            </div>
          </div>
        </div>

        <button
          className="absolute -right-3 top-[86px] hidden size-7 place-items-center rounded-full border border-line bg-white text-muted shadow-sm hover:text-teal md:grid"
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          onClick={onToggleCollapse}
        >
          {collapsed ? <ChevronRight size={14} /> : <ChevronLeft size={14} />}
        </button>
      </aside>
    </>
  )
}
