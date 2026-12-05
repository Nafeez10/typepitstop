import type { HTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

export const Card = ({ className, ...props }: HTMLAttributes<HTMLDivElement>) => (
  <div
    className={cn(
      'rounded-xl border border-[var(--tp-border)] bg-[var(--tp-bg-subtle)] p-6 text-[var(--tp-text)] shadow-sm',
      className,
    )}
    {...props}
  />
);

