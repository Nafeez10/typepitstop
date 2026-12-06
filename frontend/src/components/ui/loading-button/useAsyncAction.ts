import { useCallback, useEffect, useRef, useState } from 'react';
import type { UseFormHandleSubmit, FieldValues } from 'react-hook-form';
import type {
  AsyncActionState,
  AsyncActionStatus,
  UseAsyncActionOptions,
} from './types';

export const useAsyncAction = ({
  action,
  resetAfter = 1400,
  onError,
}: UseAsyncActionOptions): AsyncActionState => {
  const [status, setStatus] = useState<AsyncActionStatus>('idle');

  const phaseRef = useRef<AsyncActionStatus>('idle');
  const runIdRef = useRef(0);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const aliveRef = useRef(true);

  const actionRef = useRef(action);
  const errorHandlerRef = useRef(onError);

  useEffect(() => {
    actionRef.current = action;
    errorHandlerRef.current = onError;
  });

  const clearResetTimer = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const reset = useCallback(() => {
    runIdRef.current += 1;
    clearResetTimer();
    phaseRef.current = 'idle';
    setStatus('idle');
  }, [clearResetTimer]);

  const run = useCallback(() => {
    if (phaseRef.current === 'pending') {
      return;
    }

    clearResetTimer();
    const currentRunId = ++runIdRef.current;
    phaseRef.current = 'pending';
    setStatus('pending');

    const settle = (nextStatus: 'success' | 'error') => {
      if (!aliveRef.current || currentRunId !== runIdRef.current) {
        return;
      }
      clearResetTimer();
      phaseRef.current = nextStatus;
      setStatus(nextStatus);
      timerRef.current = setTimeout(() => {
        if (!aliveRef.current || currentRunId !== runIdRef.current) {
          return;
        }
        phaseRef.current = 'idle';
        setStatus('idle');
      }, resetAfter);
    };

    Promise.resolve()
      .then(() => actionRef.current())
      .then(
        () => settle('success'),
        (error: unknown) => {
          errorHandlerRef.current?.(error);
          settle('error');
        },
      );
  }, [clearResetTimer, resetAfter]);

  useEffect(() => {
    aliveRef.current = true;
    return () => {
      aliveRef.current = false;
      clearResetTimer();
    };
  }, [clearResetTimer]);

  return {
    status,
    run,
    reset,
    pending: status === 'pending',
  };
};

export const submitWithValidation = <TFieldValues extends FieldValues>(
  handleSubmit: UseFormHandleSubmit<TFieldValues>,
  onValid: (values: TFieldValues) => Promise<void>,
): Promise<void> =>
  new Promise((resolve, reject) => {
    const wrappedSubmit = handleSubmit(
      async (values) => {
        try {
          await onValid(values);
          resolve();
        } catch (error) {
          reject(error);
        }
      },
      () => reject(new Error('Validation failed')),
    );
    void wrappedSubmit();
  });

export const usePrefersReducedMotion = (): boolean => {
  const [reduced, setReduced] = useState(() =>
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  );

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return undefined;
    }
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const handleChange = () => setReduced(mediaQuery.matches);
    mediaQuery.addEventListener?.('change', handleChange);
    return () => mediaQuery.removeEventListener?.('change', handleChange);
  }, []);

  return reduced;
};

