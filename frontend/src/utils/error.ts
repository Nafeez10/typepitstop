import axios from 'axios';

interface BackendErrorShape {
  error?: {
    code?: string;
    message?: string;
  };
  message?: string;
}

export const extractErrorMessage = (
  error: unknown,
  fallback = 'Something went wrong. Please try again.',
): string => {
  if (axios.isAxiosError<BackendErrorShape>(error)) {
    const apiMessage = error.response?.data?.error?.message ?? error.response?.data?.message;
    if (apiMessage && apiMessage.trim().length > 0) {
      return apiMessage;
    }
    if (error.message) {
      return error.message;
    }
  }

  if (error instanceof Error && error.message.trim().length > 0) {
    return error.message;
  }

  return fallback;
};

