import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { searchApi } from './api'
import type { SearchHistoryItem, SearchParams } from './types'

export const searchKeys = {
  all: ['search'] as const,
  results: (params: SearchParams) => [...searchKeys.all, 'results', params] as const,
  history: () => [...searchKeys.all, 'history'] as const,
}

/** The backend needs at least 2 characters. */
export const MIN_QUERY = 2

export function useSearch(params: SearchParams, enabled = true) {
  const client = useQueryClient()
  return useQuery({
    queryKey: searchKeys.results(params),
    queryFn: async () => {
      const results = await searchApi.search(params)
      // A saved search changes "Recent Searches".
      if (params.save !== false) void client.invalidateQueries({ queryKey: searchKeys.history() })
      return results
    },
    enabled: enabled && params.q.trim().length >= MIN_QUERY,
    placeholderData: keepPreviousData,
    staleTime: 30_000,
  })
}

export function useSearchHistory(enabled = true) {
  return useQuery({ queryKey: searchKeys.history(), queryFn: searchApi.history, enabled })
}

export function useRemoveSearchHistory() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (item: SearchHistoryItem) => searchApi.removeHistory(item.id),
    onMutate: (item) =>
      client.setQueryData<SearchHistoryItem[]>(searchKeys.history(), (items) =>
        items?.filter((entry) => entry.id !== item.id),
      ),
    onError: () => void client.invalidateQueries({ queryKey: searchKeys.history() }),
  })
}

export function useClearSearchHistory() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: searchApi.clearHistory,
    onMutate: () => client.setQueryData<SearchHistoryItem[]>(searchKeys.history(), []),
    onError: () => void client.invalidateQueries({ queryKey: searchKeys.history() }),
  })
}
