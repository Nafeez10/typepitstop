import { createContext } from 'react';
import type { AuthUser, GuestPlayerInfo, SessionIdentity } from '@/types';

export interface AuthContextValue {
  session: SessionIdentity | null;
  user: AuthUser | null;
  guest: GuestPlayerInfo | null;
  playerKey: string | null;
  displayName: string;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (payload: { email: string; password: string }) => Promise<void>;
  logout: () => Promise<void>;
  refreshSession: () => Promise<void>;
  updateGuestDisplayName: (displayName: string) => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

