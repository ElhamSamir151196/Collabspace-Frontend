import { useMutation, useQuery } from '@tanstack/react-query'
import { aiApi } from './api'
import type { AskAiBody } from './types'

export const aiKeys = {
  all: ['ai'] as const,
  status: () => [...aiKeys.all, 'status'] as const,
}

/** Whether AI features are on; they are hidden when the admin turned AI off. */
export function useAiStatus() {
  return useQuery({
    queryKey: aiKeys.status(),
    queryFn: aiApi.status,
    staleTime: 5 * 60_000,
  })
}

export function useAskAi() {
  return useMutation({ mutationFn: (body: AskAiBody) => aiApi.ask(body) })
}
