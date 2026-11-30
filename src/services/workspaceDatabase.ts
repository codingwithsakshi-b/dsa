import { openDB, type IDBPDatabase } from 'idb'
import { createEmptyWorkspace } from '../data/emptyWorkspace'
import type { WorkspaceData } from '../types/domain'

const databaseName = 'dsa-prep-studio'
const databaseVersion = 3
const workspaceStore = 'workspace'
const sourceStore = 'source'
const workspaceKey = 'current'
const sourceKey = 'original'

let databasePromise: Promise<IDBPDatabase> | undefined

function getDatabase(): Promise<IDBPDatabase> {
  if (!databasePromise) {
    databasePromise = openDB(databaseName, databaseVersion, {
      upgrade(database) {
        if (!database.objectStoreNames.contains(workspaceStore)) {
          database.createObjectStore(workspaceStore)
        }
        if (!database.objectStoreNames.contains(sourceStore)) {
          database.createObjectStore(sourceStore)
        }
      },
    }).catch((error: unknown) => {
      databasePromise = undefined
      throw error
    })
  }
  return databasePromise
}

export async function loadWorkspace(): Promise<WorkspaceData> {
  const database = await getDatabase()
  const transaction = database.transaction([workspaceStore, sourceStore], 'readonly')
  const [saved, archivedSource] = await Promise.all([
    transaction.objectStore(workspaceStore).get(workspaceKey),
    transaction.objectStore(sourceStore).get(sourceKey),
  ]) as [unknown, ArchivedSource | undefined]
  await transaction.done
  if (saved === undefined) return createEmptyWorkspace()
  if (isCurrentWorkspace(saved)) {
    const workspace = saved as WorkspaceData
    const originalWorkbookBytes = workspace.originalWorkbookBytes ?? archivedSource?.bytes ?? null
    const loaded = { ...workspace, originalWorkbookBytes }
    if (workspace.originalWorkbookBytes) await saveWorkspace(loaded)
    return loaded
  }
  if (isPhaseTwoWorkspace(saved)) {
    const migrated: WorkspaceData = {
      ...saved,
      schemaVersion: 3,
      originalWorkbookBytes: saved.originalWorkbookBytes ?? archivedSource?.bytes ?? null,
      sourceDashboardRows: [],
    }
    await saveWorkspace(migrated)
    return migrated
  }
  if (isPhaseOneWorkspace(saved)) {
    const migrated = createEmptyWorkspace()
    migrated.studyTasks = (saved.studyTasks ?? []).filter(isLegacyStudyTask).map((task) => ({
      id: task.id,
      title: task.title,
      topicId: null,
      date: task.date,
      plannedMinutes: task.plannedMinutes,
      completed: task.completed,
    }))
    await saveWorkspace(migrated)
    return migrated
  }
  throw new Error('Stored workspace data has an unsupported format. Restore a DSA Prep Studio backup to continue.')
}

export async function saveWorkspace(workspace: WorkspaceData): Promise<void> {
  const database = await getDatabase()
  const transaction = database.transaction([workspaceStore, sourceStore], 'readwrite')
  const sourceObjectStore = transaction.objectStore(sourceStore)
  const archived = await sourceObjectStore.get(sourceKey) as ArchivedSource | undefined
  if (workspace.originalWorkbookBytes) {
    const sha256 = workspace.importMetadata?.sha256 ?? ''
    if (!archived || archived.sha256 !== sha256) {
      await sourceObjectStore.put({ sha256, bytes: workspace.originalWorkbookBytes }, sourceKey)
    }
  } else if (archived) {
    await sourceObjectStore.delete(sourceKey)
  }
  await transaction.objectStore(workspaceStore).put({ ...workspace, originalWorkbookBytes: null }, workspaceKey)
  await transaction.done
}

export async function clearWorkspace(): Promise<void> {
  const database = await getDatabase()
  const transaction = database.transaction([workspaceStore, sourceStore], 'readwrite')
  await Promise.all([
    transaction.objectStore(workspaceStore).delete(workspaceKey),
    transaction.objectStore(sourceStore).delete(sourceKey),
  ])
  await transaction.done
}

interface ArchivedSource {
  sha256: string
  bytes: ArrayBuffer
}

function isCurrentWorkspace(value: unknown): value is WorkspaceData {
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
    && Boolean(workspace.progress)
}

interface PhaseTwoWorkspace extends Omit<WorkspaceData, 'schemaVersion' | 'sourceDashboardRows'> {
  schemaVersion: 2
}

function isPhaseTwoWorkspace(value: unknown): value is PhaseTwoWorkspace {
  if (!value || typeof value !== 'object') return false
  const workspace = value as Record<string, unknown>
  return workspace.schemaVersion === 2
    && Array.isArray(workspace.topics)
    && Array.isArray(workspace.videos)
    && Array.isArray(workspace.assignments)
    && Array.isArray(workspace.concepts)
    && Array.isArray(workspace.revisions)
    && Array.isArray(workspace.questions)
    && Array.isArray(workspace.importIssues)
    && Array.isArray(workspace.mockTests)
    && Array.isArray(workspace.studyTasks)
    && Boolean(workspace.progress)
}

interface LegacyPhaseOneWorkspace {
  topics?: unknown[]
  videos?: unknown[]
  assignments?: unknown[]
  concepts?: unknown[]
  revisions?: unknown[]
  questions?: unknown[]
  studyTasks?: unknown[]
}

function isPhaseOneWorkspace(value: unknown): value is LegacyPhaseOneWorkspace {
  if (!value || typeof value !== 'object' || 'schemaVersion' in value) return false
  return ['topics', 'videos', 'assignments', 'concepts', 'revisions', 'questions'].every(
    (key) => Array.isArray((value as Record<string, unknown>)[key]),
  )
}

interface LegacyStudyTask {
  id: string
  title: string
  date: string
  plannedMinutes: number
  completed: boolean
}

function isLegacyStudyTask(value: unknown): value is LegacyStudyTask {
  if (!value || typeof value !== 'object') return false
  const task = value as Partial<LegacyStudyTask>
  return typeof task.id === 'string'
    && typeof task.title === 'string'
    && typeof task.date === 'string'
    && typeof task.plannedMinutes === 'number'
    && typeof task.completed === 'boolean'
}
