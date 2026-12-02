import { Pagination } from '@/components/ui'
import { FileGrid } from '@/features/files/components/FileGrid'
import { useMyFiles } from '@/features/files/hooks'
import { useUrlParams } from '@/lib/url-state'

/** Files tab (my profile only): every file I uploaded, newest first. */
export function ProfileFilesPage() {
  const { params, set } = useUrlParams()
  const page = Math.max(1, Number(params.get('page')) || 1)
  const files = useMyFiles({ sort: '-created_at', page, per_page: 12 })

  return (
    <>
      <FileGrid
        files={files.data?.items}
        error={files.error}
        onRetry={() => void files.refetch()}
        showSource
        emptyTitle="You haven't uploaded any files yet"
        emptyDescription="Files you add to projects, tasks and chats will show up here."
      />
      {files.data && (
        <Pagination
          meta={files.data.pagination}
          itemLabel="files"
          onPageChange={(next) => set('page', next > 1 ? String(next) : undefined)}
        />
      )}
    </>
  )
}
