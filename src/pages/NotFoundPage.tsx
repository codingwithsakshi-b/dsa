import { ArrowLeft, Compass } from 'lucide-react'
import { Link } from 'react-router-dom'
import { PageHeader } from '../components/PageHeader'
import { Card } from '../components/ui/card'

export function NotFoundPage() {
  return (
    <>
      <PageHeader eyebrow="404" title="This page isn't in your study plan." description="The link may have changed, or the page may not exist." />
      <Card className="max-w-xl">
        <div className="flex items-center gap-4 p-6">
          <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-mint text-teal"><Compass size={21} /></span>
          <div>
            <p className="text-sm font-medium text-ink">Head back to your dashboard</p>
            <Link to="/dashboard" className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-teal hover:text-teal-dark">
              <ArrowLeft size={14} /> Return to dashboard
            </Link>
          </div>
        </div>
      </Card>
    </>
  )
}
