import { useCallback, useRef, useState } from 'react'
import { useWorkspace } from './useWorkspace'
import type { WorkspaceData } from '../types/domain'

export function useWorkspaceMutation() {
  const { update } = useWorkspace()
  const pendingWrites = useRef(0)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const commit = useCallback(async (updater: (workspace: WorkspaceData) => WorkspaceData): Promise<boolean> => {
    pendingWrites.current += 1
    setSaving(true)
    setError(null)
    try {
      await update(updater)
      return true
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Your change could not be saved.')
      return false
    } finally {
      pendingWrites.current -= 1
      setSaving(pendingWrites.current > 0)
    }
  }, [update])

  return { commit, saving, error, clearError: () => setError(null) }
}
