import { AlertTriangle, CheckCircle2, FileSpreadsheet, Import, LoaderCircle, ShieldCheck } from 'lucide-react'
import { useState, type ChangeEvent } from 'react'
import { useWorkspace } from '../hooks/useWorkspace'
import { useWorkspaceMutation } from '../hooks/useWorkspaceMutation'
import type { WorkbookImportPreview } from '../services/workbookService'
import { applyWorkbookImport, isDuplicateWorkbook } from '../services/workspaceImportService'
import { Button } from './ui/button'
import { Card } from './ui/card'
import { Badge } from './ui/badge'

const recordCounts = [
  ['Topics', 'topics'],
  ['Videos', 'videos'],
  ['Assignments', 'assignments'],
  ['Concepts', 'concepts'],
  ['Revision rows', 'revisions'],
  ['Practice questions', 'questions'],
] as const

const exampleGroups = [
  { label: 'Syllabus topics', records: (preview: WorkbookImportPreview) => preview.data.topics.slice(0, 3).map((topic) => `Unit ${topic.unitNumber ?? '—'} · ${topic.subtopic}`) },
  { label: 'Video resources', records: (preview: WorkbookImportPreview) => preview.data.videos.slice(0, 3).map((video) => `${video.title} · ${video.url || 'No URL supplied'}`) },
  { label: 'Assignment questions', records: (preview: WorkbookImportPreview) => preview.data.assignments.slice(0, 3).map((question) => `${question.assignment} ${question.questionNumber} · ${question.question}`) },
  { label: 'Concepts', records: (preview: WorkbookImportPreview) => preview.data.concepts.slice(0, 3).map((concept) => `${concept.unit} · ${concept.title}`) },
  { label: 'Revision topics', records: (preview: WorkbookImportPreview) => preview.data.revisions.slice(0, 3).map((revision) => revision.topicName) },
  { label: 'Practice questions', records: (preview: WorkbookImportPreview) => preview.data.questions.slice(0, 3).map((question) => `${question.source} · ${question.prompt}`) },
] as const

export function WorkbookImportPanel() {
  const { workspace } = useWorkspace()
  const { commit, saving, error: saveError } = useWorkspaceMutation()
  const [preview, setPreview] = useState<WorkbookImportPreview | null>(null)
  const [inspecting, setInspecting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [importedHash, setImportedHash] = useState<string | null>(null)
  const duplicate = Boolean(workspace && preview && isDuplicateWorkbook(workspace, preview))
  const blockingErrors = preview?.issues.filter((issue) => issue.severity === 'error') ?? []
  const warningCount = preview?.issues.filter((issue) => issue.severity === 'warning').length ?? 0

  async function onFileSelected(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0]
    event.currentTarget.value = ''
    if (!file) return
    setInspecting(true)
    setError(null)
    setMessage(null)
    setImportedHash(null)
    setPreview(null)
    try {
      const { inspectWorkbook } = await import('../services/workbookService')
      setPreview(await inspectWorkbook(file))
    } catch (inspectionError) {
      setError(inspectionError instanceof Error ? inspectionError.message : 'The workbook could not be inspected.')
    } finally {
      setInspecting(false)
    }
  }

  async function confirmImport() {
    if (!preview || !workspace || duplicate || blockingErrors.length) return
    setError(null)
    setMessage(null)
    const success = await commit((current) => applyWorkbookImport(current, preview))
    if (success) {
      setImportedHash(preview.sha256)
      setMessage(`Imported ${preview.fileName}. Existing progress for matching records was retained.`)
    }
  }

  const imported = importedHash !== null && importedHash === preview?.sha256

  return (
    <Card className="p-5 sm:p-6">
      <div className="flex items-start gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#eff1fa] text-[#6672a0]">
          <FileSpreadsheet size={18} aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="text-sm font-semibold text-ink">Import your preparation workbook</h2>
          <p className="mt-1 text-xs leading-5 text-muted">
            Select an Excel file to inspect all worksheets and records. Nothing is saved until you confirm the preview.
          </p>
        </div>
      </div>

      <div className="mt-5 flex flex-col gap-3 rounded-xl border border-dashed border-line bg-paper p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-medium text-ink">Explicit import, no automatic sync</p>
          <p className="mt-1 text-xs leading-5 text-muted">
            The original workbook is archived locally. Re-imports update source records without resetting your progress.
          </p>
        </div>
        <label className="inline-flex min-h-10 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl border border-line bg-white px-4 text-sm font-semibold text-ink transition-colors hover:bg-paper has-[:disabled]:pointer-events-none has-[:disabled]:opacity-50">
          {inspecting ? <LoaderCircle className="animate-spin" size={15} aria-hidden="true" /> : <FileSpreadsheet size={15} aria-hidden="true" />}
          {inspecting ? 'Inspecting…' : 'Choose workbook'}
          <input
            type="file"
            accept=".xlsx,.xls"
            aria-label="Choose an Excel workbook"
            className="sr-only"
            disabled={inspecting || saving}
            onChange={(event) => void onFileSelected(event)}
          />
        </label>
      </div>

      {workspace?.importMetadata && (
        <div className="mt-4 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted">
          <CheckCircle2 size={14} className="text-emerald-600" aria-hidden="true" />
          <span>Current source: <strong className="font-semibold text-ink">{workspace.importMetadata.fileName}</strong></span>
          <span>·</span>
          <span>Imported {new Date(workspace.importMetadata.importedAt).toLocaleString()}</span>
        </div>
      )}

      {(error || saveError) && (
        <p className="mt-4 flex items-start gap-2 rounded-xl bg-rose-50 p-3 text-xs leading-5 text-rose-700" role="alert">
          <AlertTriangle className="mt-0.5 shrink-0" size={15} aria-hidden="true" />
          {error ?? saveError}
        </p>
      )}
      {message && (
        <p className="mt-4 flex items-start gap-2 rounded-xl bg-emerald-50 p-3 text-xs leading-5 text-emerald-800" role="status">
          <CheckCircle2 className="mt-0.5 shrink-0" size={15} aria-hidden="true" />
          {message}
        </p>
      )}

      {preview && (
        <div className="mt-5 border-t border-line pt-5">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0">
              <p className="break-all text-sm font-semibold text-ink">{preview.fileName}</p>
              <p className="mt-1 text-xs text-muted">{formatBytes(preview.fileSize)} · SHA-256 duplicate check</p>
            </div>
            {duplicate ? (
              <Badge className="w-fit bg-amber-50 text-amber-800">Already imported</Badge>
            ) : blockingErrors.length ? (
              <Badge className="w-fit bg-rose-50 text-rose-800">Import blocked</Badge>
            ) : (
              <Badge className="w-fit bg-emerald-50 text-emerald-800">Ready to import</Badge>
            )}
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
            {recordCounts.map(([label, key]) => (
              <div key={key} className="rounded-xl bg-paper p-3">
                <p className="text-[11px] text-muted">{label}</p>
                <p className="mt-1 text-lg font-semibold text-ink">{preview.data[key].length}</p>
              </div>
            ))}
          </div>

          <div className="mt-4 overflow-x-auto rounded-xl border border-line">
            <table className="w-full min-w-[560px] text-left text-xs">
              <thead className="bg-paper text-muted">
                <tr>
                  <th scope="col" className="px-3 py-2.5 font-semibold">Worksheet</th>
                  <th scope="col" className="px-3 py-2.5 font-semibold">Non-empty rows</th>
                  <th scope="col" className="px-3 py-2.5 font-semibold">Mapped records</th>
                  <th scope="col" className="px-3 py-2.5 font-semibold">Formulas</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {preview.sheetReports.map((sheet) => (
                  <tr key={sheet.sheetName}>
                    <th scope="row" className="px-3 py-2.5 font-medium text-ink">{sheet.sheetName}</th>
                    <td className="px-3 py-2.5 text-muted">{sheet.nonEmptyRows}</td>
                    <td className="px-3 py-2.5 text-muted">{sheet.importedRecords}</td>
                    <td className="px-3 py-2.5 text-muted">{sheet.formulaCount}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <details className="mt-3 rounded-xl border border-line p-3">
            <summary className="cursor-pointer text-xs font-semibold text-ink">Inspect detected headers and column types</summary>
            <div className="mt-3 space-y-3">
              {preview.sheetReports.map((sheet) => (
                <section key={sheet.sheetName} className="rounded-lg bg-paper p-3">
                  <h3 className="text-xs font-semibold text-ink">{sheet.sheetName}</h3>
                  <p className="mt-1 text-[10px] text-muted">{sheet.headerRow ? `Header row ${sheet.headerRow}` : 'Free-form worksheet'} · {sheet.headers.length} detected headers</p>
                  {sheet.headers.length > 0 && <p className="mt-2 break-words text-[10px] leading-5 text-muted">Headers: {sheet.headers.join(' · ')}</p>}
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {Object.entries(sheet.columnTypes).map(([column, types]) => (
                      <span key={column} className="rounded-md border border-line bg-white px-2 py-1 text-[9px] text-muted">
                        {column}: {types.map(readableCellType).join(', ')}
                      </span>
                    ))}
                  </div>
                </section>
              ))}
            </div>
          </details>

          <details className="mt-3 rounded-xl border border-line p-3">
            <summary className="cursor-pointer text-xs font-semibold text-ink">Preview imported record examples</summary>
            <div className="mt-3 grid gap-3 md:grid-cols-2">
              {exampleGroups.map(({ label, records }) => (
                <section key={label} className="rounded-lg bg-paper p-3">
                  <h3 className="text-xs font-semibold text-ink">{label}</h3>
                  <ul className="mt-2 space-y-2">
                    {records(preview).map((record, index) => <li key={`${label}-${index}`} className="break-words text-[10px] leading-5 text-muted">{record}</li>)}
                  </ul>
                </section>
              ))}
            </div>
          </details>

          <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-muted">
            <ShieldCheck size={14} className="text-teal" aria-hidden="true" />
            <span>{preview.formulaCount} formulas detected. Data summaries are calculated from the imported records.</span>
            <span>·</span>
            <span>{warningCount} warning{warningCount === 1 ? '' : 's'}</span>
          </div>

          {!!preview.issues.length && (
            <details className="mt-3 rounded-xl border border-line p-3">
              <summary className="cursor-pointer text-xs font-semibold text-ink">
                Review {preview.issues.length} import note{preview.issues.length === 1 ? '' : 's'}
              </summary>
              <ul className="mt-3 max-h-60 space-y-2 overflow-auto">
                {preview.issues.map((issue, index) => (
                  <li key={`${issue.sheetName}-${issue.row}-${index}`} className="rounded-lg bg-paper p-2.5 text-xs leading-5">
                    <div className="flex flex-wrap gap-x-2">
                      <span className={`font-semibold ${issue.severity === 'error' ? 'text-rose-700' : issue.severity === 'warning' ? 'text-amber-800' : 'text-muted'}`}>
                        {issue.severity.toUpperCase()}
                      </span>
                      <span className="font-medium text-ink">{issue.sheetName}{issue.row ? ` · row ${issue.row}` : ''}</span>
                    </div>
                    <p className="mt-1 text-muted">{issue.message}</p>
                    {issue.values && <p className="mt-1 break-all text-[10px] text-muted">{issue.values.map(displayValue).join(' · ')}</p>}
                  </li>
                ))}
              </ul>
            </details>
          )}

          {duplicate && (
            <p className="mt-3 rounded-xl bg-amber-50 p-3 text-xs leading-5 text-amber-800" role="status">
              This exact workbook has already been imported. No duplicate data will be added, and your existing progress is unchanged.
            </p>
          )}

          {!duplicate && (
            <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs leading-5 text-muted">
                {blockingErrors.length
                  ? 'Resolve the worksheet errors before importing.'
                  : 'Matching topic, video and question progress will be preserved.'}
              </p>
              <Button
                onClick={() => void confirmImport()}
                disabled={Boolean(blockingErrors.length) || saving || imported}
                className="shrink-0"
              >
                {saving ? <LoaderCircle size={15} className="animate-spin" aria-hidden="true" /> : imported ? <CheckCircle2 size={15} aria-hidden="true" /> : <Import size={15} aria-hidden="true" />}
                {saving ? 'Saving workbook…' : imported ? 'Workbook imported' : 'Confirm and import'}
              </Button>
            </div>
          )}
        </div>
      )}
    </Card>
  )
}

function formatBytes(bytes: number): string {
  return bytes < 1024 ? `${bytes} bytes` : `${(bytes / 1024).toFixed(1)} KB`
}

function displayValue(value: unknown): string {
  if (value === null || value === undefined) return ''
  return typeof value === 'string' ? value : String(value)
}

function readableCellType(type: string): string {
  const labels: Record<string, string> = { s: 'text', n: 'number', b: 'boolean', d: 'date', e: 'error', z: 'blank' }
  return labels[type] ?? type
}
