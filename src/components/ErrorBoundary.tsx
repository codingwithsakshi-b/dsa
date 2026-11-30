import { Component, type ReactNode } from 'react'
import { AlertTriangle, RefreshCw } from 'lucide-react'
import { Button } from './ui/button'
import { Card } from './ui/card'

interface ErrorBoundaryState {
  error: Error | null
}

export class ErrorBoundary extends Component<{ children: ReactNode }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { error: null }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error }
  }

  render() {
    if (!this.state.error) return this.props.children
    return (
      <div className="grid min-h-screen place-items-center bg-paper p-5">
        <Card className="max-w-lg p-6">
          <div className="flex items-start gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-rose-50 text-rose-600">
              <AlertTriangle size={19} aria-hidden="true" />
            </span>
            <div>
              <h1 className="text-lg font-semibold text-ink">This page ran into a problem</h1>
              <p className="mt-1 text-sm leading-6 text-muted">{this.state.error.message}</p>
              <Button className="mt-4" variant="secondary" onClick={() => this.setState({ error: null })}>
                <RefreshCw size={15} aria-hidden="true" />
                Try again
              </Button>
            </div>
          </div>
        </Card>
      </div>
    )
  }
}
