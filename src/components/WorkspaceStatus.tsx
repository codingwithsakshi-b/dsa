import { AlertCircle, RefreshCw } from 'lucide-react'
import { Button } from './ui/button'
import { Card } from './ui/card'
import { useWorkspace } from '../hooks/useWorkspace'

export function WorkspaceStatus() {
  const { loading, error, reload } = useWorkspace()

  if (loading) {
    return (
      <div className="grid min-h-[50vh] place-items-center">
        <div className="flex items-center gap-3 text-sm text-muted" role="status">
          <span className="size-5 animate-spin rounded-full border-2 border-teal/20 border-t-teal" />
          Opening your local workspace…
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <Card className="mx-auto mt-12 max-w-xl p-6 sm:p-8">
        <div className="flex gap-4">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-rose-50 text-rose-600">
            <AlertCircle size={20} aria-hidden="true" />
          </span>
          <div>
            <h2 className="font-semibold text-ink">Your local workspace could not be opened</h2>
            <p className="mt-1 text-sm leading-6 text-muted">{error}</p>
            <Button className="mt-4" variant="secondary" onClick={() => void reload()}>
              <RefreshCw size={15} aria-hidden="true" />
              Try again
            </Button>
          </div>
        </div>
      </Card>
    )
  }

  return null
}
