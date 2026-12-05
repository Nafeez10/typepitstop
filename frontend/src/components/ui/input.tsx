import type { InputHTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {}

export const Input = ({ className, ...props }: InputProps) => (
  <input
    className={cn(
      'flex min-h-11 w-full rounded-md border border-[var(--tp-border)] bg-[var(--tp-bg)] px-3 py-2 text-base text-[var(--tp-text)] placeholder:text-[var(--tp-subtext)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--tp-accent)] disabled:cursor-not-allowed disabled:opacity-50 aria-[invalid=true]:border-[var(--tp-error)]',
      className,
    )}
    {...props}
  />
);

