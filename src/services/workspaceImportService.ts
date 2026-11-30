import { mergeImportedProgress } from '../utils/progress'
import type { WorkspaceData } from '../types/domain'
import type { WorkbookImportPreview } from './workbookService'

export function isDuplicateWorkbook(workspace: WorkspaceData, preview: WorkbookImportPreview): boolean {
  return workspace.importMetadata?.sha256 === preview.sha256
    && workspace.topics.length === preview.data.topics.length
    && workspace.videos.length === preview.data.videos.length
    && workspace.assignments.length === preview.data.assignments.length
    && workspace.concepts.length === preview.data.concepts.length
    && workspace.revisions.length === preview.data.revisions.length
    && workspace.questions.length === preview.data.questions.length
    && workspace.sourceDashboardRows.length === preview.data.sourceDashboardRows.length
}

export function applyWorkbookImport(
  current: WorkspaceData,
  preview: WorkbookImportPreview,
  importedAt = new Date().toISOString(),
): WorkspaceData {
  const errors = preview.issues.filter((issue) => issue.severity === 'error')
  if (errors.length) {
    throw new Error(`Fix ${errors.length} workbook structure error${errors.length === 1 ? '' : 's'} before importing.`)
  }

  return {
    ...current,
    importMetadata: {
      fileName: preview.fileName,
      importedAt,
      sha256: preview.sha256,
      fileSize: preview.fileSize,
      sheetNames: preview.sheetReports.map((sheet) => sheet.sheetName),
      sheetRowCounts: Object.fromEntries(preview.sheetReports.map((sheet) => [sheet.sheetName, sheet.importedRecords])),
      formulaCount: preview.formulaCount,
    },
    originalWorkbookBytes: preview.originalBytes.slice(0),
    importIssues: preview.issues,
    ...preview.data,
    progress: mergeImportedProgress(current.progress, preview.data),
  }
}
