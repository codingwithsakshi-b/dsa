import { lazy, Suspense } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AppLayout } from './layouts/AppLayout'
import { WorkspaceProvider } from './providers/WorkspaceProvider'
import { ThemeProvider } from './providers/ThemeProvider'
import { ErrorBoundary } from './components/ErrorBoundary'

const DashboardPage = lazy(() => import('./pages/DashboardPage').then((module) => ({ default: module.DashboardPage })))
const SyllabusPage = lazy(() => import('./pages/SyllabusPage').then((module) => ({ default: module.SyllabusPage })))
const VideosPage = lazy(() => import('./pages/VideosPage').then((module) => ({ default: module.VideosPage })))
const AssignmentsPage = lazy(() => import('./pages/AssignmentsPage').then((module) => ({ default: module.AssignmentsPage })))
const AlgorithmsPage = lazy(() => import('./pages/AlgorithmsPage').then((module) => ({ default: module.AlgorithmsPage })))
const RevisionsPage = lazy(() => import('./pages/RevisionsPage').then((module) => ({ default: module.RevisionsPage })))
const PracticePage = lazy(() => import('./pages/PracticePage').then((module) => ({ default: module.PracticePage })))
const PlannerPage = lazy(() => import('./pages/PlannerPage').then((module) => ({ default: module.PlannerPage })))
const SettingsPage = lazy(() => import('./pages/SettingsPage').then((module) => ({ default: module.SettingsPage })))
const NotFoundPage = lazy(() => import('./pages/NotFoundPage').then((module) => ({ default: module.NotFoundPage })))

function App() {
  return (
    <ThemeProvider>
      <WorkspaceProvider>
        <BrowserRouter>
          <ErrorBoundary>
            <Suspense fallback={<div className="grid min-h-screen place-items-center text-sm text-muted">Loading your workspace…</div>}>
              <Routes>
                <Route element={<AppLayout />}>
                  <Route index element={<Navigate to="/dashboard" replace />} />
                  <Route path="/dashboard" element={<DashboardPage />} />
                  <Route path="/syllabus" element={<SyllabusPage />} />
                  <Route path="/videos" element={<VideosPage />} />
                  <Route path="/assignments" element={<AssignmentsPage />} />
                  <Route path="/algorithms" element={<AlgorithmsPage />} />
                  <Route path="/revisions" element={<RevisionsPage />} />
                  <Route path="/practice" element={<PracticePage />} />
                  <Route path="/planner" element={<PlannerPage />} />
                  <Route path="/settings" element={<SettingsPage />} />
                  <Route path="*" element={<NotFoundPage />} />
                </Route>
              </Routes>
            </Suspense>
          </ErrorBoundary>
        </BrowserRouter>
      </WorkspaceProvider>
    </ThemeProvider>
  )
}

export default App
