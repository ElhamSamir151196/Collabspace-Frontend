import { Paperclip } from 'lucide-react'
import { useState } from 'react'
import type { ReactNode } from 'react'
import { ConfirmDialog, EmptyState, ErrorState, Skeleton } from '@/components/ui'
import type { ApiError } from '@/lib/api'
import { notify } from '@/lib/notify'
import { cn } from '@/lib/utils'
import type { Attachment } from '@/types/models'
import { useDeleteFile } from '../hooks'
import { FileCard } from './FileCard'

export interface FileGridProps {
  files: Attachment[] | undefined
  error?: ApiError | null
  onRetry?: () => void
  /** Allow deleting (each file still needs `can.delete`). */
  deletable?: boolean
  showSource?: boolean
  emptyTitle?: string
  emptyDescription?: ReactNode
  /** Number of columns on wide screens. */
  columns?: 1 | 2 | 3
}

/** Cards of files with loading / error / empty states and delete confirmation. */
export function FileGrid({
  files,
  error,
  onRetry,
  deletable = true,
  showSource,
  emptyTitle = 'No files yet',
  emptyDescription,
  columns = 3,
}: FileGridProps) {
  const remove = useDeleteFile()
  const [deleting, setDeleting] = useState<Attachment | null>(null)
  const grid = cn('grid gap-3', columns >= 2 && 'sm:grid-cols-2', columns === 3 && 'lg:grid-cols-3')

  if (error && !files) return <ErrorState error={error} onRetry={onRetry} />
  if (!files) {
    return (
      <div className={grid}>
        {Array.from({ length: columns * 2 }, (_, index) => (
          <Skeleton key={index} className="h-20 rounded-card" />
        ))}
      </div>
    )
  }
  if (files.length === 0) {
    return <EmptyState icon={<Paperclip />} title={emptyTitle} description={emptyDescription} />
  }

  return (
    <>
      <div className={grid}>
        {files.map((file) => (
          <FileCard
            key={file.id}
            file={file}
            showSource={showSource}
            onDelete={deletable ? setDeleting : undefined}
          />
        ))}
      </div>

      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(open) => !open && setDeleting(null)}
        title="Delete file?"
        description={
          <>
            <strong className="text-foreground">{deleting?.name}</strong> will be deleted for
            everyone. This can&apos;t be undone.
          </>
        }
        confirmLabel="Delete file"
        destructive
        loading={remove.isPending}
        onConfirm={() =>
          deleting &&
          remove.mutate(deleting, {
            onSuccess: ({ message }) => notify.success(message ?? 'File deleted.'),
            onSettled: () => setDeleting(null),
          })
        }
      />
    </>
  )
}
