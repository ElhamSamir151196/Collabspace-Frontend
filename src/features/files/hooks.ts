import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { dashboardKeys } from '@/features/dashboard/hooks'
import { projectKeys } from '@/features/projects/hooks'
import { taskKeys } from '@/features/tasks/hooks'
import type { Attachment } from '@/types/models'
import { filesApi } from './api'
import type { FileListParams, FileOwner } from './api'

export const fileKeys = {
  all: ['files'] as const,
  list: (owner: FileOwner, params: FileListParams) => [...fileKeys.all, owner, params] as const,
  mine: (params: FileListParams) => [...fileKeys.all, 'mine', params] as const,
}

// Download links are signed for 30 minutes: refresh file lists well before that, and when
// the user comes back to the tab, so a link on screen always works.
const freshLinks = {
  staleTime: 5 * 60_000,
  refetchInterval: 20 * 60_000,
  refetchOnWindowFocus: true,
} as const

export function useFiles(owner: FileOwner, params: FileListParams = {}, enabled = true) {
  return useQuery({
    queryKey: fileKeys.list(owner, params),
    queryFn: () => filesApi.list(owner, params),
    placeholderData: keepPreviousData,
    enabled,
    ...freshLinks,
  })
}

export function useMyFiles(params: FileListParams = {}) {
  return useQuery({
    queryKey: fileKeys.mine(params),
    queryFn: () => filesApi.mine(params),
    placeholderData: keepPreviousData,
    ...freshLinks,
  })
}

/** After uploads / deletes: file lists, task cards (paperclip count) and the dashboard. */
function useInvalidateFiles() {
  const client = useQueryClient()
  return (owner?: FileOwner) => {
    void client.invalidateQueries({ queryKey: fileKeys.all })
    void client.invalidateQueries({ queryKey: dashboardKeys.all })
    void client.invalidateQueries({ queryKey: taskKeys.all })
    if (owner?.type === 'project') {
      void client.invalidateQueries({ queryKey: projectKeys.detail(owner.slug) })
    }
  }
}

export function useUploadFiles(owner: FileOwner) {
  const invalidate = useInvalidateFiles()
  return useMutation({
    mutationFn: (files: File[]) => filesApi.upload(owner, files),
    onSuccess: () => invalidate(owner),
  })
}

export function useDeleteFile() {
  const invalidate = useInvalidateFiles()
  return useMutation({
    mutationFn: (file: Attachment) => filesApi.delete(file.id),
    onSuccess: () => invalidate(),
  })
}
