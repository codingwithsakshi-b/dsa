import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { createEmptyWorkspace } from '../data/emptyWorkspace'
import { WorkspaceContext } from '../contexts/workspaceContext'
import { clearWorkspace, loadWorkspace, saveWorkspace } from '../services/workspaceDatabase'
import type { WorkspaceData } from '../types/domain'

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'An unexpected storage error occurred.'
}

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const [workspace, setWorkspace] = useState<WorkspaceData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const workspaceRef = useRef<WorkspaceData | null>(null)
  const writeQueue = useRef<Promise<void>>(Promise.resolve())

  const reload = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const loaded = await loadWorkspace()
      workspaceRef.current = loaded
      setWorkspace(loaded)
    } catch (loadError) {
      setError(errorMessage(loadError))
    } finally {
      setLoading(false)
    }
  }, [])

  const reset = useCallback(async () => {
    const operation = writeQueue.current.then(async () => {
      await clearWorkspace()
      const empty = createEmptyWorkspace()
      workspaceRef.current = empty
      setWorkspace(empty)
      setError(null)
    })
    writeQueue.current = operation.then(() => undefined, () => undefined)
    await operation
  }, [])

  const update = useCallback(async (updater: (workspace: WorkspaceData) => WorkspaceData) => {
    const operation = writeQueue.current.then(async () => {
      const current = workspaceRef.current
      if (!current) throw new Error('The local workspace is not ready to save changes.')
      const updated = updater(current)
      await saveWorkspace(updated)
      workspaceRef.current = updated
      setWorkspace(updated)
    })
    writeQueue.current = operation.then(() => undefined, () => undefined)
    await operation
  }, [])

  useEffect(() => {
    let active = true
    loadWorkspace()
      .then((data) => {
        if (active) {
          workspaceRef.current = data
          setWorkspace(data)
        }
      })
      .catch((loadError: unknown) => {
        if (active) setError(errorMessage(loadError))
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [])

  const value = useMemo(
    () => ({ workspace, loading, error, reload, reset, update }),
    [workspace, loading, error, reload, reset, update],
  )

  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>
}
