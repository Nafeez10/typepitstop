import { useCallback, useMemo, type ReactNode } from 'react';
import { AuthAPI, useSessionMe } from '@/api/routes/AuthAPI';
import { StorageKeys } from '@/enum/StorageKeys';
import { AuthContext, type AuthContextValue } from './AuthContext';

interface Props {
  children: ReactNode;
}

export const AuthProvider = ({ children }: Props) => {
  const { session, isLoading, mutate } = useSessionMe();

  const login = useCallback(
    async (payload: { email: string; password: string }) => {
      const response = await AuthAPI.login(payload);
      localStorage.setItem(StorageKeys.TOKEN, response.accessToken);
      await mutate();
    },
    [mutate],
  );

  const logout = useCallback(async () => {
    try {
      await AuthAPI.logout();
    } finally {
      localStorage.removeItem(StorageKeys.TOKEN);
      localStorage.removeItem(StorageKeys.THEME);
      localStorage.removeItem(StorageKeys.SETTINGS);
      localStorage.removeItem(StorageKeys.CUSTOM_THEMES);
      await mutate();
    }
  }, [mutate]);

  const refreshSession = useCallback(async () => {
    await mutate();
  }, [mutate]);

  const updateGuestDisplayName = useCallback(
    async (displayName: string) => {
      await AuthAPI.updateGuestName({ displayName });
      await mutate();
    },
    [mutate],
  );

  const value = useMemo<AuthContextValue>(() => {
    const user = session?.user ?? null;
    const guest = session?.guest ?? null;
    const isAuthenticated = session?.identityType === 'user' && user !== null;

    return {
      session,
      user,
      guest,
      playerKey: session?.playerKey ?? null,
      displayName: user?.username ?? guest?.displayName ?? 'Driver',
      isAuthenticated,
      isLoading,
      login,
      logout,
      refreshSession,
      updateGuestDisplayName,
    };
  }, [session, isLoading, login, logout, refreshSession, updateGuestDisplayName]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
