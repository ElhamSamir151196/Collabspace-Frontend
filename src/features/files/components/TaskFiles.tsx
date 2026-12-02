import { Plus } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui'
import { useFiles } from '../hooks'
import { FileGrid } from './FileGrid'
import { UploadFilesModal } from './UploadFilesModal'

/** "Files" section of the task details: list + upload (anyone who can see the task). */
export function TaskFiles({ taskId, taskTitle }: { taskId: number; taskTitle: string }) {
  const owner = { type: 'task', id: taskId } as const
  const files = useFiles(owner, { sort: '-created_at', per_page: 50 })
  const [uploading, setUploading] = useState(false)

  return (
    <section aria-labelledby={`task-${taskId}-files`}>
      <div className="mb-2 flex items-center justify-between">
        <h3 id={`task-${taskId}-files`} className="text-xs font-medium text-muted">
          Files {files.data ? `(${files.data.pagination.total ?? files.data.items.length})` : ''}
        </h3>
        <Button variant="ghost" size="sm" onClick={() => setUploading(true)}>
          <Plus /> Upload
        </Button>
      </div>
      <FileGrid
        files={files.data?.items}
        error={files.error}
        onRetry={() => void files.refetch()}
        columns={2}
        emptyTitle="No files on this task"
      />
      <UploadFilesModal
        open={uploading}
        onOpenChange={setUploading}
        owner={owner}
        title={`Upload files to "${taskTitle}"`}
      />
    </section>
  )
}
