import type { InputHTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {}

export const Input = ({ className, ...props }: InputProps) => (
  <input
    className={cn(
      'flex min-h-11 w-full rounded-md border border-[var(--tp-border)] bg-[var(--tp-bg)] px-3 py-2 text-base text-[var(--tp-text)] placeholder:text-[var(--tp-subtext)] transition-colors focus-visible:border-[var(--tp-accent)] focus-visible:ring-1 focus-visible:ring-[var(--tp-accent)]/30 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50 aria-[invalid=true]:border-[var(--tp-error)] focus-visible:aria-[invalid=true]:border-[var(--tp-error)] focus-visible:aria-[invalid=true]:ring-[var(--tp-error)]/30',
      className,
    )}
    {...props}
  />
);

