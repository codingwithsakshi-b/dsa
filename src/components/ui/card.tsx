import type { HTMLAttributes } from 'react'
import { cn } from '../../utils/cn'

export function Card({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <section
      className={cn('rounded-2xl border border-line bg-white shadow-[0_2px_12px_rgba(27,59,50,0.035)]', className)}
      {...props}
    />
  )
}
