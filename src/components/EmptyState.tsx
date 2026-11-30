import { BookOpen } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { Link } from 'react-router-dom'

interface EmptyStateProps {
  icon?: LucideIcon
  title: string
  description: string
  actionLabel?: string
  actionTo?: string
  compact?: boolean
}

export function EmptyState({
  icon: Icon = BookOpen,
  title,
  description,
  actionLabel,
  actionTo,
  compact = false,
}: EmptyStateProps) {
  return (
    <div className={`flex flex-col items-center text-center ${compact ? 'py-8' : 'py-12 sm:py-16'}`}>
      <span className="mb-4 grid size-12 place-items-center rounded-2xl bg-mint text-teal">
        <Icon size={21} strokeWidth={1.8} aria-hidden="true" />
      </span>
      <h3 className="text-sm font-semibold text-ink">{title}</h3>
      <p className="mt-1.5 max-w-sm text-sm leading-6 text-muted">{description}</p>
      {actionLabel && actionTo && (
        <Link
          className="mt-5 inline-flex min-h-10 items-center justify-center rounded-xl border border-line bg-white px-4 text-sm font-semibold text-ink transition-colors hover:bg-paper"
          to={actionTo}
        >
          {actionLabel}
        </Link>
      )}
    </div>
  )
}
