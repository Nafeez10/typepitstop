import type { AxiosRequestConfig } from 'axios';
import { axiosInstance } from './axios/axiosInstance';

export const swrFetcher = async <TData = unknown>(
  url: string,
  config?: AxiosRequestConfig,
): Promise<TData> => {
  const response = await axiosInstance.get<TData>(url, { ...config });
  return response.data;
};

