import { Download, Paperclip } from 'lucide-react'
import { Card, CardHeader, EmptyState } from '@/components/ui'
import { FileTypeIcon } from '@/features/files/components/FileTypeIcon'
import { formatDay, formatTime } from '@/lib/format'
import type { Attachment } from '@/types/models'
import { ViewAllLink } from './ViewAllLink'

/**
 * "Recent Files": the latest files in the user's projects.
 * Downloads use the signed `download_url` (valid 30 minutes); the dashboard query is
 * refetched long before that, so the links shown are always fresh.
 */
export function RecentFilesCard({ files }: { files: Attachment[] }) {
  return (
    <Card>
      <CardHeader title="Recent Files" action={<ViewAllLink to="/profile/files" label="files" />} />
      {files.length === 0 ? (
        <EmptyState
          icon={<Paperclip />}
          title="No files yet"
          description="Files uploaded to your projects and tasks will show up here."
        />
      ) : (
        <ul className="flex flex-col divide-y divide-border">
          {files.map((file) => (
            <li key={file.id} className="flex items-center gap-3 py-2.5 first:pt-0 last:pb-0">
              <FileTypeIcon type={file.type.value} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium" title={file.name}>
                  {file.name}
                </p>
                <p className="truncate text-[11px] text-muted">
                  {file.uploaded_by ? `By ${file.uploaded_by.name} • ` : ''}
                  {file.created_at
                    ? `${formatDay(file.created_at)} ${formatTime(file.created_at)}`
                    : file.size_human}
                </p>
              </div>
              <a
                href={file.download_url}
                download={file.name}
                className="rounded-lg p-1.5 text-muted hover:bg-surface-muted hover:text-foreground"
                aria-label={`Download ${file.name}`}
              >
                <Download className="size-4" />
              </a>
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}
