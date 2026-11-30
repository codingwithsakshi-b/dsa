import { cva, type VariantProps } from 'class-variance-authority'
import type { ButtonHTMLAttributes } from 'react'
import { cn } from '../../utils/cn'

const buttonStyles = cva(
  'inline-flex min-h-10 items-center justify-center gap-2 whitespace-nowrap rounded-xl px-4 text-sm font-semibold transition-colors disabled:pointer-events-none disabled:opacity-50',
  {
    variants: {
      variant: {
        primary: 'bg-teal text-white shadow-sm hover:bg-teal-dark',
        secondary: 'border border-line bg-white text-ink hover:bg-paper',
        ghost: 'text-muted hover:bg-paper hover:text-ink',
        subtle: 'bg-mint text-teal-dark hover:bg-[#d9eee6]',
        danger: 'bg-rose-50 text-rose-700 hover:bg-rose-100',
      },
      size: {
        default: '',
        sm: 'min-h-9 rounded-lg px-3 text-xs',
        icon: 'size-10 min-h-0 p-0',
      },
    },
    defaultVariants: { variant: 'primary', size: 'default' },
  },
)

export interface ButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonStyles> {}

export function Button({ className, variant, size, ...props }: ButtonProps) {
  return <button className={cn(buttonStyles({ variant, size }), className)} {...props} />
}
