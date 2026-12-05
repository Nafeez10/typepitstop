import useSWR from 'swr';
import { axiosInstance } from '@/api/axios/axiosInstance';
import { swrFetcher } from '@/api/swrFetcher';
import type {
  PassageQueryParams,
  PassageResponse,
  SubmitSoloResultPayload,
  TestHistoryQueryParams,
  TestHistoryResponse,
  UserStatsResponse,
} from './types';

export const TypingAPI = {
  fetchPassage: (params: PassageQueryParams) =>
    axiosInstance
      .get<PassageResponse>('/typing/passage', { params })
      .then((response) => response.data),

  submitSoloResult: (payload: SubmitSoloResultPayload) =>
    axiosInstance
      .post<{ result: TestHistoryResponse['results'][number] }>('/typing/results', payload)
      .then((response) => response.data),
};

export const useUserStats = (enabled: boolean) => {
  const key = enabled ? '/typing/stats' : null;
  const { data, error, isLoading, mutate } = useSWR<UserStatsResponse>(key, swrFetcher);
  return {
    stats: data?.stats ?? null,
    error,
    isLoading,
    mutate,
  };
};

export const useTestHistory = (enabled: boolean, query: TestHistoryQueryParams) => {
  const searchParams = new URLSearchParams();
  if (query.limit !== undefined) searchParams.set('limit', String(query.limit));
  if (query.offset !== undefined) searchParams.set('offset', String(query.offset));
  if (query.mode) searchParams.set('mode', query.mode);

  const key = enabled ? `/typing/history?${searchParams.toString()}` : null;
  const { data, error, isLoading, mutate } = useSWR<TestHistoryResponse>(key, swrFetcher);

  return {
    results: data?.results ?? [],
    totalCount: data?.totalCount ?? 0,
    error,
    isLoading,
    mutate,
  };
};

