import type { ReactNode } from 'react';

export type AsyncActionStatus = 'idle' | 'pending' | 'success' | 'error';
export type LoadingButtonVariant = 'primary' | 'secondary';
export type LoadingButtonSize = 'sm' | 'md' | 'lg';

export interface UseAsyncActionOptions {
  action: () => unknown;
  resetAfter?: number;
  onError?: (error: unknown) => void;
}

export interface AsyncActionState {
  status: AsyncActionStatus;
  run: () => void;
  reset: () => void;
  pending: boolean;
}

export interface LoadingButtonProps {
  onAction?: () => unknown;
  status?: AsyncActionStatus;
  type?: 'button' | 'submit' | 'reset';
  variant?: LoadingButtonVariant;
  size?: LoadingButtonSize;
  idleIcon?: ReactNode;
  children: string;
  pendingLabel?: string;
  successLabel?: string;
  errorLabel?: string;
  resetAfter?: number;
  disabled?: boolean;
  onError?: (error: unknown) => void;
  className?: string;
}

