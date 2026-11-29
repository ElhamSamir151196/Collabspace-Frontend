import { QueryClient } from '@tanstack/react-query'
import { ApiError } from '@/lib/api/errors'

// Every query / mutation error is an ApiError (the Axios interceptor converts them).
declare module '@tanstack/react-query' {
  interface Register {
    defaultError: ApiError
  }
}

/** Client errors (4xx) won't succeed on retry; network errors and 5xx get two more tries. */
function shouldRetry(failureCount: number, error: unknown): boolean {
  if (error instanceof ApiError && error.status >= 400 && error.status < 500) return false
  return failureCount < 2
}

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: shouldRetry,
      refetchOnWindowFocus: false,
    },
    mutations: {
      retry: false,
    },
  },
})
