import { Plus, Search } from 'lucide-react'
import { useState } from 'react'
import { Button, Input, Pagination, Select } from '@/components/ui'
import type { FileListParams } from '@/features/files/api'
import { FileGrid } from '@/features/files/components/FileGrid'
import { UploadFilesModal } from '@/features/files/components/UploadFilesModal'
import { useFiles } from '@/features/files/hooks'
import { useUrlParams, useUrlSearch } from '@/lib/url-state'
import type { FileType } from '@/types/models'
import { useProjectContext } from '../context'

const TYPE_OPTIONS: { value: FileType; label: string }[] = [
  { value: 'document', label: 'Documents' },
  { value: 'image', label: 'Images' },
  { value: 'spreadsheet', label: 'Spreadsheets' },
  { value: 'presentation', label: 'Presentations' },
  { value: 'design', label: 'Design' },
  { value: 'code', label: 'Code' },
  { value: 'archive', label: 'Archives' },
]

const PER_PAGE = 12

/**
 * Project › Files (Figma "Files"): the 3 latest files, then every file of the project
 * and its tasks with search, type filter and pages. Any project member can upload.
 */
export function ProjectFilesPage() {
  const { project } = useProjectContext()
  const owner = { type: 'project', slug: project.slug } as const
  const { params, set } = useUrlParams()
  const search = useUrlSearch()
  const type = (params.get('type') as FileType | null) ?? undefined
  const page = Math.max(1, Number(params.get('page')) || 1)
  const [uploading, setUploading] = useState(false)

  const recent = useFiles(owner, { sort: '-created_at', per_page: 3 })
  const query: FileListParams = {
    search: search.value || undefined,
    type,
    sort: '-created_at',
    page,
    per_page: PER_PAGE,
  }
  const all = useFiles(owner, query)
  const filtered = Boolean(search.value || type)

  return (
    <div className="flex flex-col gap-8">
      {/* Hidden while the project has no files: the section below says so already. */}
      {(recent.data?.items.length ?? 0) > 0 && (
        <section aria-labelledby="recent-files">
          <h2 id="recent-files" className="mb-3 text-lg font-semibold">
            Recent Files
          </h2>
          <FileGrid files={recent.data?.items} showSource />
        </section>
      )}

      <section aria-labelledby="all-files">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <h2 id="all-files" className="text-lg font-semibold">
            All Files
            {all.data?.pagination.total ? (
              <span className="ms-2 text-sm font-normal text-muted">
                ({all.data.pagination.total})
              </span>
            ) : null}
          </h2>
          <div className="flex flex-wrap items-center gap-2">
            <div className="w-full sm:w-56">
              <Input
                type="search"
                aria-label="Search files"
                placeholder="Search files"
                leadingIcon={<Search />}
                value={search.text}
                onChange={(event) => search.setText(event.target.value)}
                className="rounded-full bg-surface-muted"
              />
            </div>
            <Select
              variant="pill"
              aria-label="File type"
              placeholder="All types"
              options={TYPE_OPTIONS}
              value={type ?? ''}
              onChange={(event) => set('type', event.target.value || undefined)}
            />
            <Button pill size="sm" onClick={() => setUploading(true)}>
              Upload File <Plus />
            </Button>
          </div>
        </div>

        <div aria-busy={all.isFetching}>
          <FileGrid
            files={all.data?.items}
            error={all.error}
            onRetry={() => void all.refetch()}
            showSource
            emptyTitle={filtered ? 'No files match your search' : 'No files yet'}
            emptyDescription={
              filtered
                ? 'Try another name or type.'
                : 'Upload designs, documents and anything the team needs.'
            }
          />
        </div>
        {all.data && (
          <Pagination
            meta={all.data.pagination}
            itemLabel="files"
            onPageChange={(next) => set('page', next > 1 ? String(next) : undefined)}
          />
        )}
      </section>

      <UploadFilesModal
        open={uploading}
        onOpenChange={setUploading}
        owner={owner}
        title={`Upload files to ${project.name}`}
      />
    </div>
  )
}
