import { Menu } from 'lucide-react'
import { useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { AppSidebar } from '../components/AppSidebar'
import { WorkspaceStatus } from '../components/WorkspaceStatus'
import { useWorkspace } from '../hooks/useWorkspace'

const pageNames: Record<string, string> = {
  '/dashboard': 'Dashboard',
  '/syllabus': 'Syllabus tracker',
  '/videos': 'YouTube learning hub',
  '/assignments': 'Assignment tracker',
  '/algorithms': 'Algorithms & concepts',
  '/revisions': 'Revision center',
  '/practice': 'Practice & mock tests',
  '/planner': 'Study planner',
  '/settings': 'Settings',
}

export function AppLayout() {
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const { pathname } = useLocation()
  const { workspace, loading, error } = useWorkspace()

  return (
    <div className="flex min-h-screen bg-paper">
      <AppSidebar
        collapsed={collapsed}
        mobileOpen={mobileOpen}
        onToggleCollapse={() => setCollapsed((value) => !value)}
        onCloseMobile={() => setMobileOpen(false)}
      />
      <div className="min-w-0 flex-1">
        <header className="topbar-surface sticky top-0 z-20 flex h-[68px] items-center justify-between border-b border-line bg-paper/90 px-4 backdrop-blur-md sm:px-7 lg:px-10">
          <div className="flex items-center gap-3">
            <button
              className="grid size-9 place-items-center rounded-xl border border-line bg-white text-ink md:hidden"
              aria-label="Open navigation menu"
              aria-expanded={mobileOpen}
              onClick={() => setMobileOpen(true)}
            >
              <Menu size={18} />
            </button>
            <div>
              <p className="text-sm font-semibold text-ink">{pageNames[pathname] ?? 'DSA Prep Studio'}</p>
              <p className="hidden text-[11px] text-muted sm:block">A focused space for your preparation</p>
            </div>
          </div>
          <div className="flex items-center gap-2 rounded-full border border-line bg-white px-3 py-1.5">
            <span className={`size-1.5 rounded-full ${error ? 'bg-rose-500' : loading ? 'bg-amber-400' : 'bg-teal'}`} />
            <span className="text-[11px] font-medium text-muted">
              {error ? 'Storage issue' : loading ? 'Opening workspace' : workspace ? 'Saved on this device' : 'Local workspace'}
            </span>
          </div>
        </header>
        <main className="mx-auto w-full max-w-[1480px] px-4 py-7 sm:px-7 sm:py-9 lg:px-10">
          {loading || error ? <WorkspaceStatus /> : <div className="page-enter"><Outlet /></div>}
        </main>
      </div>
    </div>
  )
}
