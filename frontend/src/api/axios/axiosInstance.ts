import axios, { AxiosError, type InternalAxiosRequestConfig } from 'axios';
import { toast } from 'sonner';
import { StorageKeys } from '@/enum/StorageKeys';
import { extractErrorMessage } from '@/utils/error';

interface RetryableRequestConfig extends InternalAxiosRequestConfig {
  _retryAttempted?: boolean;
}

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? '/api/v1';

export const axiosInstance = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
    'X-CSRF-Protection': '1',
  },
});

let activeRefreshPromise: Promise<string | null> | null = null;

const refreshAccessTokenSingleFlight = async (): Promise<string | null> => {
  if (!activeRefreshPromise) {
    activeRefreshPromise = axiosInstance
      .post<{ accessToken: string }>('/auth/refresh')
      .then((response) => {
        const nextToken = response.data.accessToken;
        localStorage.setItem(StorageKeys.TOKEN, nextToken);
        return nextToken;
      })
      .catch(() => {
        localStorage.removeItem(StorageKeys.TOKEN);
        return null;
      })
      .finally(() => {
        activeRefreshPromise = null;
      });
  }
  return activeRefreshPromise;
};

axiosInstance.interceptors.request.use((config) => {
  const token = localStorage.getItem(StorageKeys.TOKEN);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  config.headers['X-CSRF-Protection'] = '1';
  return config;
});

axiosInstance.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as RetryableRequestConfig | undefined;
    const requestUrl = originalRequest?.url ?? '';
    const isAuthBypassRoute =
      requestUrl.includes('/auth/login') || requestUrl.includes('/auth/refresh');

    if (error.response?.status === 401 && originalRequest && !isAuthBypassRoute) {
      if (!originalRequest._retryAttempted && localStorage.getItem(StorageKeys.TOKEN)) {
        originalRequest._retryAttempted = true;
        const refreshedToken = await refreshAccessTokenSingleFlight();
        if (refreshedToken) {
          originalRequest.headers.Authorization = `Bearer ${refreshedToken}`;
          return axiosInstance(originalRequest);
        }
      }

      localStorage.removeItem(StorageKeys.TOKEN);
      if (window.location.pathname === '/profile') {
        setTimeout(() => {
          window.location.assign('/login');
        }, 1000);
      }
      return Promise.reject(error);
    }

    if (!error.response) {
      toast.error('Network error. Please check your connection.');
      return Promise.reject(error);
    }

    const method = (originalRequest?.method ?? 'get').toLowerCase();
    if (method !== 'get') {
      toast.error(extractErrorMessage(error));
    }

    return Promise.reject(error);
  },
);

