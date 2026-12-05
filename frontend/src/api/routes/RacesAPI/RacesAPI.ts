import useSWR from 'swr';
import { axiosInstance } from '@/api/axios/axiosInstance';
import { swrFetcher } from '@/api/swrFetcher';
import type { CreateRoomPayload, RoomResponse } from './types';

export const RacesAPI = {
  createRoom: (payload: CreateRoomPayload) =>
    axiosInstance.post<RoomResponse>('/races/rooms', payload).then((response) => response.data),

  getRoom: (roomCode: string) =>
    axiosInstance
      .get<RoomResponse>(`/races/rooms/${encodeURIComponent(roomCode)}`)
      .then((response) => response.data),
};

export const useRoomInfo = (roomCode: string | undefined) => {
  const key = roomCode ? `/races/rooms/${encodeURIComponent(roomCode.toUpperCase())}` : null;
  const { data, error, isLoading, mutate } = useSWR<RoomResponse>(key, swrFetcher, {
    revalidateOnFocus: false,
  });

  return {
    room: data?.room ?? null,
    error,
    isLoading,
    mutate,
  };
};

