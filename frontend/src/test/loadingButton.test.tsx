import { act, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LoadingButton } from '@/components/ui/loading-button';
import { AuthContext, type AuthContextValue } from '@/context/AuthContext/AuthContext';
import LoginPage from '@/features/auth/LoginPage';

describe('LoadingButton state machine, theming & form integration', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('transitions idle -> pending -> success -> idle and prevents duplicate clicks while pending', async () => {
    vi.useFakeTimers();

    let resolveAction: (() => void) | null = null;
    const actionSpy = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          resolveAction = resolve;
        }),
    );

    render(
      <LoadingButton
        onAction={actionSpy}
        pendingLabel="Publishing..."
        successLabel="Published"
        errorLabel="Try again"
        resetAfter={1200}
      >
        Publish
      </LoadingButton>,
    );

    const button = screen.getByRole('button', { name: 'Publish' });
    expect(button).toHaveAttribute('data-status', 'idle');
    expect(button.className).toContain('bg-[var(--tp-accent)]');

    const pendingFace = button.querySelector('[data-face="pending"]');
    expect(pendingFace?.className).toContain('opacity-0');
    expect(pendingFace?.className).not.toContain('opacity-85');

    fireEvent.click(button);
    expect(button).toHaveAttribute('data-status', 'pending');
    expect(button).toHaveAttribute('aria-busy', 'true');
    expect(button).toHaveAttribute('aria-label', 'Publishing...');

    // Duplicate click while pending is ignored
    fireEvent.click(button);
    await act(async () => {
      await Promise.resolve();
    });
    expect(actionSpy).toHaveBeenCalledTimes(1);

    await act(async () => {
      resolveAction?.();
      await Promise.resolve();
    });

    expect(button).toHaveAttribute('data-status', 'success');
    expect(button).toHaveAttribute('aria-label', 'Published');
    expect(screen.getByRole('status')).toHaveTextContent('Published');

    act(() => {
      vi.advanceTimersByTime(1250);
    });
    expect(button).toHaveAttribute('data-status', 'idle');
  });

  it('transitions to error state on rejection and invokes onError', async () => {
    vi.useFakeTimers();

    const errorSpy = vi.fn();
    let rejectAction: ((reason?: unknown) => void) | null = null;
    const failingAction = vi.fn(
      () =>
        new Promise<void>((_resolve, reject) => {
          rejectAction = reject;
        }),
    );

    render(
      <LoadingButton
        variant="secondary"
        onAction={failingAction}
        onError={errorSpy}
        pendingLabel="Joining..."
        errorLabel="Failed to join"
        resetAfter={1000}
      >
        Join Room
      </LoadingButton>,
    );

    const button = screen.getByRole('button', { name: 'Join Room' });
    expect(button.className).toContain('bg-[var(--tp-bg-subtle)]');

    fireEvent.click(button);
    await act(async () => {
      await Promise.resolve();
    });
    await act(async () => {
      rejectAction?.(new Error('Network offline'));
      await Promise.resolve();
    });

    expect(errorSpy).toHaveBeenCalledTimes(1);
    expect(button).toHaveAttribute('data-status', 'error');
    expect(button).toHaveAttribute('aria-label', 'Failed to join');
    expect(screen.getByRole('status')).toHaveTextContent('Failed to join');

    act(() => {
      vi.advanceTimersByTime(1050);
    });
    expect(button).toHaveAttribute('data-status', 'idle');
  });

  it('surfaces rejected login attempts as error state in LoginPage', async () => {
    const loginMock = vi.fn(async () => {
      throw new Error('Invalid email or password');
    });

    const authMock: AuthContextValue = {
      session: null,
      user: null,
      guest: null,
      playerKey: 'guest:test',
      displayName: 'Guest-1000',
      isAuthenticated: false,
      isLoading: false,
      login: loginMock,
      logout: vi.fn(async () => undefined),
      refreshSession: vi.fn(async () => undefined),
      updateGuestDisplayName: vi.fn(async () => undefined),
    };

    render(
      <MemoryRouter>
        <AuthContext.Provider value={authMock}>
          <LoginPage />
        </AuthContext.Provider>
      </MemoryRouter>,
    );

    fireEvent.change(screen.getByLabelText(/Email/i), {
      target: { value: 'driver@example.com' },
    });
    fireEvent.change(screen.getByLabelText(/^Password/i), {
      target: { value: 'wrongpassword' },
    });

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Sign In' }));
    });

    expect(loginMock).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button', { name: 'Sign in failed' })).toHaveAttribute(
      'data-status',
      'error',
    );
  });
});
