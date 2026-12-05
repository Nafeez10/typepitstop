import useSWR from 'swr';
import { axiosInstance } from '@/api/axios/axiosInstance';
import { swrFetcher } from '@/api/swrFetcher';
import type {
  CreateCustomThemePayload,
  CustomThemeListResponse,
  CustomThemeResponse,
  DeleteCustomThemeResponse,
  EmailActionPayload,
  LoginPayload,
  LoginResponse,
  RegisterPayload,
  RegisterResponse,
  ResetPasswordPayload,
  SessionMeResponse,
  UpdateCustomThemePayload,
  UpdateGuestNamePayload,
  UpdatePreferencesPayload,
  VerifyEmailPayload,
  WsTicketResponse,
} from './types';

export const AuthAPI = {
  register: (payload: RegisterPayload) =>
    axiosInstance.post<RegisterResponse>('/auth/register', payload).then((response) => response.data),

  verifyEmail: (payload: VerifyEmailPayload) =>
    axiosInstance
      .post<{ message: string }>('/auth/verify-email', payload)
      .then((response) => response.data),

  resendVerification: (payload: EmailActionPayload) =>
    axiosInstance
      .post<{ message: string }>('/auth/resend-verification', payload)
      .then((response) => response.data),

  login: (payload: LoginPayload) =>
    axiosInstance.post<LoginResponse>('/auth/login', payload).then((response) => response.data),

  refresh: () =>
    axiosInstance.post<{ accessToken: string }>('/auth/refresh').then((response) => response.data),

  logout: () =>
    axiosInstance.post<{ message: string }>('/auth/logout').then((response) => response.data),

  forgotPassword: (payload: EmailActionPayload) =>
    axiosInstance
      .post<{ message: string }>('/auth/forgot-password', payload)
      .then((response) => response.data),

  resetPassword: (payload: ResetPasswordPayload) =>
    axiosInstance
      .post<{ message: string }>('/auth/reset-password', payload)
      .then((response) => response.data),

  issueWsTicket: () =>
    axiosInstance.post<WsTicketResponse>('/auth/ws-ticket').then((response) => response.data),

  updatePreferences: (payload: UpdatePreferencesPayload) =>
    axiosInstance
      .patch<{ user: LoginResponse['user'] }>('/auth/preferences', payload)
      .then((response) => response.data),

  createTheme: (payload: CreateCustomThemePayload) =>
    axiosInstance
      .post<CustomThemeResponse>('/auth/themes', payload)
      .then((response) => response.data),

  updateTheme: (themeId: string, payload: UpdateCustomThemePayload) =>
    axiosInstance
      .patch<CustomThemeResponse>(`/auth/themes/${encodeURIComponent(themeId)}`, payload)
      .then((response) => response.data),

  deleteTheme: (themeId: string) =>
    axiosInstance
      .delete<DeleteCustomThemeResponse>(`/auth/themes/${encodeURIComponent(themeId)}`)
      .then((response) => response.data),

  updateGuestName: (payload: UpdateGuestNamePayload) =>
    axiosInstance
      .patch<{ guest: { id: string; displayName: string } }>('/auth/session/guest-name', payload)
      .then((response) => response.data),
};

export const useSessionMe = () => {
  const { data, error, isLoading, mutate } = useSWR<SessionMeResponse>(
    '/auth/session/me',
    swrFetcher,
    {
      revalidateOnFocus: false,
      shouldRetryOnError: false,
    },
  );

  return {
    session: data ?? null,
    error,
    isLoading,
    mutate,
  };
};

export const useCustomThemes = (isAuthenticated: boolean) => {
  const key = isAuthenticated ? '/auth/themes' : null;
  const { data, error, isLoading, mutate } = useSWR<CustomThemeListResponse>(key, swrFetcher, {
    revalidateOnFocus: false,
  });

  return {
    themes: data?.themes ?? [],
    error,
    isLoading,
    mutate,
  };
};
