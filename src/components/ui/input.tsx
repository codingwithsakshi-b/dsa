import { forwardRef, type InputHTMLAttributes } from 'react'
import { cn } from '../../utils/cn'

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(
  ({ className, ...props }, ref) => (
    <input
      ref={ref}
      className={cn(
        'h-10 w-full rounded-xl border border-line bg-white px-3.5 text-sm text-ink outline-none placeholder:text-muted/70 focus:border-teal/50 focus:ring-4 focus:ring-teal/10',
        className,
      )}
      {...props}
    />
  ),
)
Input.displayName = 'Input'

export function Select({
  className,
  ...props
}: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      className={cn(
        'h-10 min-w-32 rounded-xl border border-line bg-white px-3.5 text-sm text-ink outline-none focus:border-teal/50 focus:ring-4 focus:ring-teal/10',
        className,
      )}
      {...props}
    />
  )
}
