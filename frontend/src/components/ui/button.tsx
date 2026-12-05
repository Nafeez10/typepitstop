import type { ButtonHTMLAttributes } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 rounded-md text-sm font-medium transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--tp-accent)] disabled:pointer-events-none disabled:opacity-50',
  {
    variants: {
      variant: {
        default: 'bg-[var(--tp-accent)] text-[var(--tp-accent-text)] hover:opacity-90',
        secondary:
          'bg-[var(--tp-bg-subtle)] text-[var(--tp-text)] border border-[var(--tp-border)] hover:border-[var(--tp-accent)]',
        ghost: 'text-[var(--tp-subtext)] hover:text-[var(--tp-text)] hover:bg-[var(--tp-bg-subtle)]',
        destructive: 'bg-[var(--tp-error)] text-white hover:opacity-90',
      },
      size: {
        default: 'h-10 px-4 py-2',
        sm: 'h-8 px-3 text-xs',
        lg: 'h-11 px-6 text-base',
        icon: 'h-9 w-9',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
);

export interface ButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export const Button = ({ className, variant, size, type = 'button', ...props }: ButtonProps) => (
  <button
    type={type}
    className={cn(buttonVariants({ variant, size, className }))}
    {...props}
  />
);

