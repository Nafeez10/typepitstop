import type {
  AuthUser,
  CustomThemePalette,
  CustomThemeRecord,
  RaceIndicatorMode,
  SessionIdentity,
  UserTypingPreferences,
} from '@/types';

export interface RegisterPayload {
  username: string;
  email: string;
  password: string;
}

export interface RegisterResponse {
  message: string;
  user: {
    userId: string;
    username: string;
    email: string;
  };
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface LoginResponse {
  accessToken: string;
  user: AuthUser;
}

export interface VerifyEmailPayload {
  token: string;
}

export interface EmailActionPayload {
  email: string;
}

export interface ResetPasswordPayload {
  token: string;
  newPassword: string;
}

export interface UpdatePreferencesPayload {
  preferredTheme?: string;
  preferredIndicator?: RaceIndicatorMode;
  preferences?: Partial<UserTypingPreferences>;
}

export interface CreateCustomThemePayload {
  name: string;
  palette: CustomThemePalette;
}

export interface UpdateCustomThemePayload {
  name?: string;
  palette?: CustomThemePalette;
}

export interface CustomThemeListResponse {
  themes: CustomThemeRecord[];
}

export interface CustomThemeResponse {
  theme: CustomThemeRecord;
}

export interface DeleteCustomThemeResponse {
  resetPreferredThemeTo: string | null;
}

export interface UpdateGuestNamePayload {
  displayName: string;
}

export interface WsTicketResponse {
  ticket: string;
  expiresInSeconds: number;
}

export type SessionMeResponse = SessionIdentity;
