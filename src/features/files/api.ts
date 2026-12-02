import { api } from '@/lib/api'
import { toFormData } from '@/lib/api/form-data'
import type { ListParams } from '@/types/api'
import type { Attachment, FileType } from '@/types/models'

export interface FileListParams extends ListParams {
  type?: FileType
  source?: 'project' | 'task' | 'message'
  uploaded_by?: number
  sort?: 'created_at' | '-created_at' | 'original_name' | '-original_name' | 'size' | '-size'
}

/** Where files belong: a project (its own + its tasks' files) or one task. */
export type FileOwner = { type: 'project'; slug: string } | { type: 'task'; id: number }

function ownerPath(owner: FileOwner): string {
  return owner.type === 'project' ? `/projects/${owner.slug}/files` : `/tasks/${owner.id}/files`
}

export const filesApi = {
  list: (owner: FileOwner, params: FileListParams = {}) =>
    api.list<Attachment>(ownerPath(owner), params),

  /** Up to 10 files, 20 MB each, sent as `files[]`. */
  upload: (owner: FileOwner, files: File[]) =>
    api.post<Attachment[]>(ownerPath(owner), toFormData({ files })),

  /** Fresh signed links (download / preview) for one file. */
  get: (id: number) => api.get<Attachment>(`/files/${id}`),

  delete: (id: number) => api.delete(`/files/${id}`),

  /** Files I uploaded (profile). */
  mine: (params: FileListParams = {}) => api.list<Attachment>('/profile/files', params),
}
