import { createContext } from 'react'
import type { WorkspaceData } from '../types/domain'

export interface WorkspaceContextValue {
  workspace: WorkspaceData | null
  loading: boolean
  error: string | null
  reload: () => Promise<void>
  reset: () => Promise<void>
  update: (updater: (workspace: WorkspaceData) => WorkspaceData) => Promise<void>
}

export const WorkspaceContext = createContext<WorkspaceContextValue | null>(null)
