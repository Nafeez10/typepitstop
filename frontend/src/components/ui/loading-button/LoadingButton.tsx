import type { MouseEvent as ReactMouseEvent } from 'react';
import { cn } from '@/lib/utils';
import { AlertMark, CheckMark, SpinnerMark } from './StatusIcons';
import type {
  LoadingButtonProps,
  LoadingButtonSize,
  LoadingButtonVariant,
} from './types';
import { useAsyncAction, usePrefersReducedMotion } from './useAsyncAction';

const SIZE_CLASSES: Record<LoadingButtonSize, string> = {
  sm: 'h-8 px-3 text-xs',
  md: 'h-9 px-3.5 text-[13px]',
  lg: 'h-11 px-6 text-sm',
};

const VARIANT_CLASSES: Record<LoadingButtonVariant, string> = {
  primary: cn(
    'border border-transparent bg-[var(--tp-accent)] text-[var(--tp-accent-text)]',
    'shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_2px_8px_-2px_color-mix(in_srgb,var(--tp-accent)_35%,transparent)]',
    'hover:opacity-92 data-[status=error]:bg-[var(--tp-error)] data-[status=error]:text-white',
  ),
  secondary: cn(
    'border border-[var(--tp-border)] bg-[var(--tp-bg-subtle)] text-[var(--tp-text)]',
    'shadow-[inset_0_1px_0_color-mix(in_srgb,var(--tp-text)_7%,transparent),0_1px_2px_rgba(0,0,0,0.28)]',
    'hover:border-[var(--tp-accent)] data-[status=error]:border-[var(--tp-error)]',
  ),
};

const LoadingButton = ({
  onAction,
  status: controlledStatus,
  type = 'button',
  variant = 'primary',
  size = 'md',
  idleIcon = null,
  children,
  pendingLabel = children,
  successLabel = 'Done',
  errorLabel = 'Try again',
  resetAfter = 1400,
  disabled = false,
  onError,
  className = '',
}: LoadingButtonProps) => {
  const reducedMotion = usePrefersReducedMotion();

  const internalAction = useAsyncAction({
    action: onAction ?? (() => undefined),
    resetAfter,
    onError,
  });

  const activeStatus = controlledStatus ?? internalAction.status;
  const isPending = activeStatus === 'pending';

  const currentLabel =
    activeStatus === 'pending'
      ? pendingLabel
      : activeStatus === 'success'
        ? successLabel
        : activeStatus === 'error'
          ? errorLabel
          : children;

  const isPrimary = variant === 'primary';

  const faces = [
    {
      key: 'idle' as const,
      text: children,
      tone: isPrimary ? 'text-[var(--tp-accent-text)]' : 'text-[var(--tp-text)]',
      icon: idleIcon,
    },
    {
      key: 'pending' as const,
      text: pendingLabel,
      tone: isPrimary
        ? 'text-[color:color-mix(in_srgb,var(--tp-accent-text)_80%,transparent)]'
        : 'text-[var(--tp-subtext)]',
      icon: <SpinnerMark still={reducedMotion || !isPending} />,
    },
    {
      key: 'success' as const,
      text: successLabel,
      tone: isPrimary ? 'text-[var(--tp-accent-text)]' : 'text-[var(--tp-accent)]',
      icon: <CheckMark />,
    },
    {
      key: 'error' as const,
      text: errorLabel,
      tone: isPrimary ? 'text-white' : 'text-[var(--tp-error)]',
      icon: <AlertMark />,
    },
  ];

  const handleClick = (event: ReactMouseEvent<HTMLButtonElement>) => {
    if (isPending) {
      event.preventDefault();
      return;
    }
    if (controlledStatus === undefined && onAction) {
      internalAction.run();
    }
  };

  return (
    <>
      <button
        type={type}
        disabled={disabled}
        data-status={activeStatus}
        aria-label={currentLabel}
        aria-busy={isPending || undefined}
        aria-disabled={isPending || undefined}
        onClick={handleClick}
        className={cn(
          'relative inline-flex cursor-pointer select-none items-center justify-center rounded-[9px] font-medium outline-none',
          'transition-[border-color,box-shadow,background-color,color,opacity,transform] duration-150',
          'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--tp-accent)]',
          'disabled:cursor-not-allowed disabled:opacity-50',
          !disabled && !isPending && !reducedMotion && 'active:translate-y-px',
          SIZE_CLASSES[size],
          VARIANT_CLASSES[variant],
          className,
        )}
        style={{ touchAction: 'manipulation' }}
      >
        <span aria-hidden="true" className="relative grid place-items-center">
          {faces.map((face) => {
            const isActiveFace = face.key === activeStatus;
            return (
              <span
                key={face.key}
                data-face={face.key}
                data-active={isActiveFace ? 'true' : 'false'}
                className={cn(
                  face.tone,
                  'col-start-1 row-start-1 flex items-center justify-center gap-1.5 whitespace-nowrap',
                  reducedMotion
                    ? ''
                    : 'transition-[opacity,transform,filter] duration-[280ms] ease-[cubic-bezier(0.22,1,0.36,1)]',
                  isActiveFace
                    ? 'translate-y-0 opacity-100 blur-0'
                    : 'pointer-events-none translate-y-[3px] opacity-0 blur-[3px]',
                )}
              >
                {face.icon}
                {face.text}
              </span>
            );
          })}
        </span>
      </button>

      <span role="status" aria-live="polite" className="sr-only">
        {activeStatus === 'success'
          ? successLabel
          : activeStatus === 'error'
            ? errorLabel
            : ''}
      </span>
    </>
  );
};

export default LoadingButton;

