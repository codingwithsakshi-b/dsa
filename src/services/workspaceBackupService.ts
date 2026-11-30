import type { WorkspaceData } from '../types/domain'

const backupFormat = 'dsa-prep-studio-backup'

export function createWorkspaceBackup(workspace: WorkspaceData): string {
  return JSON.stringify({
    format: backupFormat,
    version: 1,
    workspace: {
      ...workspace,
      originalWorkbookBytes: null,
    },
    originalWorkbookBase64: workspace.originalWorkbookBytes
      ? encodeBase64(new Uint8Array(workspace.originalWorkbookBytes))
      : null,
  })
}

export function restoreWorkspaceBackup(text: string): WorkspaceData {
  let parsed: unknown
  try {
    parsed = JSON.parse(text)
  } catch (error) {
    throw new Error(`Backup is not valid JSON: ${error instanceof Error ? error.message : 'parse error'}`)
  }
  if (!parsed || typeof parsed !== 'object') throw new Error('Backup file has an invalid structure.')

  const backup = parsed as { format?: unknown; version?: unknown; workspace?: unknown; originalWorkbookBase64?: unknown }
  if (backup.format !== backupFormat || backup.version !== 1) {
    throw new Error('This file is not a supported DSA Prep Studio backup.')
  }
  const workspace = isWorkspace(backup.workspace)
    ? backup.workspace
    : isPhaseTwoWorkspace(backup.workspace)
      ? { ...backup.workspace, schemaVersion: 3 as const, sourceDashboardRows: [] }
      : null
  if (!workspace) throw new Error('This file is not a supported DSA Prep Studio backup.')

  const sourceBytes = typeof backup.originalWorkbookBase64 === 'string'
    ? decodeBase64(backup.originalWorkbookBase64)
    : null
  return { ...workspace, originalWorkbookBytes: sourceBytes }
}

function isWorkspace(value: unknown): value is WorkspaceData {
  if (!value || typeof value !== 'object') return false
  const workspace = value as Partial<WorkspaceData>
  return workspace.schemaVersion === 3
    && Array.isArray(workspace.topics)
    && Array.isArray(workspace.videos)
    && Array.isArray(workspace.assignments)
    && Array.isArray(workspace.concepts)
    && Array.isArray(workspace.revisions)
    && Array.isArray(workspace.questions)
    && Array.isArray(workspace.mockTests)
    && Array.isArray(workspace.studyTasks)
    && Array.isArray(workspace.sourceDashboardRows)
    && isProgress(workspace.progress)
}

function isPhaseTwoWorkspace(value: unknown): value is Omit<WorkspaceData, 'schemaVersion' | 'sourceDashboardRows'> & { schemaVersion: 2 } {
  if (!value || typeof value !== 'object') return false
  const workspace = value as Record<string, unknown>
  return workspace.schemaVersion === 2
    && Array.isArray(workspace.topics)
    && Array.isArray(workspace.videos)
    && Array.isArray(workspace.assignments)
    && Array.isArray(workspace.concepts)
    && Array.isArray(workspace.revisions)
    && Array.isArray(workspace.questions)
    && Array.isArray(workspace.mockTests)
    && Array.isArray(workspace.studyTasks)
    && isProgress(workspace.progress)
}

function isProgress(value: unknown): boolean {
  if (!value || typeof value !== 'object') return false
  const progress = value as Record<string, unknown>
  return ['topics', 'videos', 'assignments', 'revisions', 'practice'].every(
    (key) => progress[key] !== null && typeof progress[key] === 'object',
  )
}

function encodeBase64(bytes: Uint8Array): string {
  let binary = ''
  for (let offset = 0; offset < bytes.length; offset += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + 0x8000))
  }
  return btoa(binary)
}

function decodeBase64(value: string): ArrayBuffer {
  let binary: string
  try {
    binary = atob(value)
  } catch {
    throw new Error('The original workbook data in this backup is corrupted.')
  }
  const bytes = new Uint8Array(binary.length)
  for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index)
  return bytes.buffer
}
