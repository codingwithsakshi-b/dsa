import { AlertTriangle, CheckCircle2, Database, Download, FileArchive, FileSpreadsheet, Laptop, Moon, Sun, Trash2, Upload } from 'lucide-react'
import { useState, type ChangeEvent } from 'react'
import { PageHeader } from '../components/PageHeader'
import { WorkbookImportPanel } from '../components/WorkbookImportPanel'
import { Button } from '../components/ui/button'
import { Card } from '../components/ui/card'
import { useTheme } from '../hooks/useTheme'
import type { ThemePreference } from '../contexts/themeContext'
import { useWorkspace } from '../hooks/useWorkspace'
import { downloadBlob } from '../utils/download'
import { createWorkspaceBackup, restoreWorkspaceBackup } from '../services/workspaceBackupService'
import type { WorkspaceData } from '../types/domain'

const themeOptions: { value: ThemePreference; label: string; detail: string; icon: typeof Sun }[] = [
  { value: 'light', label: 'Light', detail: 'Pearl white and soft mint', icon: Sun },
  { value: 'dark', label: 'Dark', detail: 'A lower-light workspace', icon: Moon },
  { value: 'system', label: 'System', detail: 'Follow your device preference', icon: Laptop },
]

export function SettingsPage() {
  const { theme, setTheme } = useTheme()
  const { workspace, reset, update } = useWorkspace()
  const [confirmingClear, setConfirmingClear] = useState(false)
  const [restoreCandidate, setRestoreCandidate] = useState<WorkspaceData | null>(null)
  const [restoreFileName, setRestoreFileName] = useState('')
  const [confirmingRestore, setConfirmingRestore] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function clearData() {
    setError(null)
    setMessage(null)
    setBusy(true)
    try {
      await reset()
      setConfirmingClear(false)
      setMessage('Local workspace data has been cleared.')
    } catch (clearError) {
      setError(clearError instanceof Error ? clearError.message : 'The local data could not be cleared.')
    } finally {
      setBusy(false)
    }
  }

  async function exportWorkbook() {
    if (!workspace) return
    try {
      const { exportPreparationWorkbook } = await import('../services/workbookExportService')
      downloadBlob(exportPreparationWorkbook(workspace), 'dsa-preparation-export.xlsx')
      setMessage('Updated preparation workbook exported.')
      setError(null)
    } catch (exportError) {
      setError(exportError instanceof Error ? exportError.message : 'The preparation workbook could not be exported.')
    }
  }

  function exportBackup() {
    if (!workspace) return
    try {
      const backup = createWorkspaceBackup(workspace)
      downloadBlob(new Blob([backup], { type: 'application/json' }), 'dsa-prep-studio-backup.json')
      setMessage('Workspace backup downloaded.')
      setError(null)
    } catch (exportError) {
      setError(exportError instanceof Error ? exportError.message : 'The workspace backup could not be created.')
    }
  }

  function exportOriginalWorkbook() {
    if (!workspace?.originalWorkbookBytes) return
    downloadBlob(
      new Blob([workspace.originalWorkbookBytes], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }),
      workspace.importMetadata?.fileName ?? 'original-workbook.xlsx',
    )
    setMessage('The archived original workbook has been downloaded.')
    setError(null)
  }

  async function onBackupSelected(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0]
    event.currentTarget.value = ''
    if (!file) return
    setError(null)
    setMessage(null)
    try {
      const backup = restoreWorkspaceBackup(await file.text())
      setRestoreCandidate(backup)
      setRestoreFileName(file.name)
      setConfirmingRestore(false)
    } catch (restoreError) {
      setRestoreCandidate(null)
      setError(restoreError instanceof Error ? restoreError.message : 'The backup could not be read.')
    }
  }

  async function confirmRestore() {
    if (!restoreCandidate) return
    setBusy(true)
    setError(null)
    setMessage(null)
    try {
      await update(() => restoreCandidate)
      setMessage(`Workspace restored from ${restoreFileName}.`)
      setRestoreCandidate(null)
      setConfirmingRestore(false)
    } catch (restoreError) {
      setError(restoreError instanceof Error ? restoreError.message : 'The backup could not be restored.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <PageHeader eyebrow="Make it yours" title="Settings" description="Manage your workbook, local study progress and display preferences." />
      <div className="grid gap-5 xl:grid-cols-[1.2fr_0.8fr]">
        <div className="space-y-5">
          <Card className="p-5 sm:p-6">
            <div className="flex items-start gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-mint text-teal"><Sun size={18} aria-hidden="true" /></span>
              <div>
                <h2 className="text-sm font-semibold text-ink">Appearance</h2>
                <p className="mt-1 text-xs leading-5 text-muted">Choose a comfortable theme for your study sessions.</p>
              </div>
            </div>
            <div className="mt-5 grid gap-2 sm:grid-cols-3">
              {themeOptions.map(({ value, label, detail, icon: Icon }) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={theme === value}
                  onClick={() => setTheme(value)}
                  className={`flex items-center gap-3 rounded-xl border p-3 text-left transition-colors ${
                    theme === value ? 'border-teal/40 bg-mint/60' : 'border-line bg-white hover:bg-paper'
                  }`}
                >
                  <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-white text-teal"><Icon size={17} aria-hidden="true" /></span>
                  <span>
                    <span className="block text-xs font-semibold text-ink">{label}</span>
                    <span className="mt-1 block text-[10px] leading-4 text-muted">{detail}</span>
                  </span>
                </button>
              ))}
            </div>
          </Card>

          <WorkbookImportPanel />

          <Card className="p-5 sm:p-6">
            <div className="flex items-start gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#eff1fa] text-[#6672a0]"><FileArchive size={18} aria-hidden="true" /></span>
              <div>
                <h2 className="text-sm font-semibold text-ink">Backup and export</h2>
                <p className="mt-1 text-xs leading-5 text-muted">
                  Export a workbook with current progress, or save a complete JSON backup for restoration on this browser.
                </p>
              </div>
            </div>
            <div className="mt-5 flex flex-wrap gap-2">
              <Button variant="primary" onClick={exportWorkbook} disabled={!workspace?.importMetadata}>
                <FileSpreadsheet size={15} aria-hidden="true" />
                Export updated workbook
              </Button>
              <Button variant="secondary" onClick={exportBackup} disabled={!workspace}>
                <Download size={15} aria-hidden="true" />
                Download backup
              </Button>
              <Button variant="secondary" onClick={exportOriginalWorkbook} disabled={!workspace?.originalWorkbookBytes}>
                <FileArchive size={15} aria-hidden="true" />
                Download original
              </Button>
            </div>
            <div className="mt-4 border-t border-line pt-4">
              <label className="inline-flex min-h-10 cursor-pointer items-center justify-center gap-2 rounded-xl border border-line bg-white px-4 text-sm font-semibold text-ink transition-colors hover:bg-paper">
                <Upload size={15} aria-hidden="true" />
                Choose backup to restore
                <input type="file" accept=".json,application/json" className="sr-only" aria-label="Choose a DSA Prep Studio backup" onChange={(event) => void onBackupSelected(event)} />
              </label>
              {restoreCandidate && (
                <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-3.5">
                  <p className="text-xs font-semibold text-amber-900">Backup ready: {restoreFileName}</p>
                  <p className="mt-1 text-xs leading-5 text-amber-800">Restoring replaces this browser’s current workspace, including its imported source and progress.</p>
                  {confirmingRestore ? (
                    <div className="mt-3 flex flex-wrap gap-2">
                      <Button variant="danger" size="sm" onClick={() => void confirmRestore()} disabled={busy}>Replace workspace</Button>
                      <Button variant="secondary" size="sm" onClick={() => setConfirmingRestore(false)}>Cancel</Button>
                    </div>
                  ) : (
                    <Button variant="secondary" size="sm" className="mt-3" onClick={() => setConfirmingRestore(true)}>Review restore</Button>
                  )}
                </div>
              )}
            </div>
          </Card>
        </div>

        <div className="space-y-5">
          <Card className="p-5 sm:p-6">
            <div className="flex items-start gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-mint text-teal"><Database size={18} aria-hidden="true" /></span>
              <div>
                <h2 className="text-sm font-semibold text-ink">Local data</h2>
                <p className="mt-1 text-xs leading-5 text-muted">Study progress is saved in this browser using IndexedDB. It does not sync to Excel automatically.</p>
              </div>
            </div>
            <div className="mt-5 divide-y divide-line rounded-xl border border-line">
              {[
                ['Syllabus topics', workspace?.topics.length ?? 0],
                ['Learning videos', workspace?.videos.length ?? 0],
                ['Assignment questions', workspace?.assignments.length ?? 0],
                ['Concepts', workspace?.concepts.length ?? 0],
                ['Practice questions', workspace?.questions.length ?? 0],
                ['Study tasks', workspace?.studyTasks.length ?? 0],
                ['Mock tests', workspace?.mockTests.length ?? 0],
              ].map(([label, count]) => (
                <div key={label} className="flex items-center justify-between px-3.5 py-3 text-xs">
                  <span className="text-muted">{label}</span>
                  <span className="font-semibold text-ink">{count}</span>
                </div>
              ))}
            </div>
          </Card>

          <Card className="border-rose-100 p-5 sm:p-6">
            <div className="flex items-start gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-rose-50 text-rose-600"><Trash2 size={18} aria-hidden="true" /></span>
              <div>
                <h2 className="text-sm font-semibold text-ink">Clear local workspace</h2>
                <p className="mt-1 text-xs leading-5 text-muted">Remove the archived workbook and all saved study progress from this browser.</p>
              </div>
            </div>
            {confirmingClear ? (
              <div className="mt-4 rounded-xl bg-rose-50 p-3.5">
                <p className="text-xs font-semibold text-rose-800">Clear all local study data?</p>
                <p className="mt-1 text-xs leading-5 text-rose-700">This cannot be undone. Download a backup first if you may need it.</p>
                <div className="mt-3 flex gap-2">
                  <Button variant="danger" size="sm" onClick={() => void clearData()} disabled={busy}>Clear data</Button>
                  <Button variant="secondary" size="sm" onClick={() => setConfirmingClear(false)}>Cancel</Button>
                </div>
              </div>
            ) : (
              <Button variant="danger" className="mt-4" onClick={() => { setMessage(null); setConfirmingClear(true) }}>
                <Trash2 size={15} aria-hidden="true" />
                Clear local data
              </Button>
            )}
          </Card>

          {(message || error) && (
            <p className={`flex items-start gap-2 rounded-xl p-3 text-xs leading-5 ${error ? 'bg-rose-50 text-rose-700' : 'bg-emerald-50 text-emerald-800'}`} role={error ? 'alert' : 'status'}>
              {error ? <AlertTriangle size={15} className="mt-0.5 shrink-0" aria-hidden="true" /> : <CheckCircle2 size={15} className="mt-0.5 shrink-0" aria-hidden="true" />}
              {error ?? message}
            </p>
          )}
        </div>
      </div>
    </>
  )
}
