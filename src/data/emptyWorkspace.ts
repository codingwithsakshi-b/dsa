import type { WorkspaceData, WorkspaceProgress } from '../types/domain'

export function createEmptyProgress(): WorkspaceProgress {
  return {
    topics: {},
    videos: {},
    assignments: {},
    revisions: {},
    practice: {},
  }
}

export function createEmptyWorkspace(): WorkspaceData {
  return {
    schemaVersion: 3,
    importMetadata: null,
    originalWorkbookBytes: null,
    importIssues: [],
    sourceDashboardRows: [],
    topics: [],
    videos: [],
    assignments: [],
    concepts: [],
    revisions: [],
    questions: [],
    mockTests: [],
    studyTasks: [],
    progress: createEmptyProgress(),
  }
}
