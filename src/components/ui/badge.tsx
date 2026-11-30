import type { HTMLAttributes } from 'react'
import { cn } from '../../utils/cn'
import type { Difficulty, TopicStatus } from '../../types/domain'
import { getTopicStatusLabel } from '../../utils/format'

type BadgeValue = TopicStatus | Difficulty | 'neutral' | 'watched' | 'unwatched'

const badgeColors: Record<BadgeValue, string> = {
  'not-started': 'bg-slate-100 text-slate-600',
  'in-progress': 'bg-amber-50 text-amber-700',
  completed: 'bg-emerald-50 text-emerald-700',
  'needs-revision': 'bg-rose-50 text-rose-700',
  easy: 'bg-emerald-50 text-emerald-700',
  medium: 'bg-amber-50 text-amber-700',
  hard: 'bg-rose-50 text-rose-700',
  unspecified: 'bg-slate-100 text-slate-600',
  neutral: 'bg-slate-100 text-slate-600',
  watched: 'bg-emerald-50 text-emerald-700',
  unwatched: 'bg-slate-100 text-slate-600',
}

export function Badge({
  value,
  children,
  className,
  ...props
}: HTMLAttributes<HTMLSpanElement> & { value?: BadgeValue }) {
  const label = children ?? (value ? getTopicStatusLabel(value) : null)
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-semibold leading-none',
        value ? badgeColors[value] : 'bg-slate-100 text-slate-600',
        className,
      )}
      {...props}
    >
      {label}
    </span>
  )
}
