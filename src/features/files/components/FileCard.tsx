import { Download, Eye, MoreVertical, Trash2 } from 'lucide-react'
import { Button, DropdownMenu, DropdownMenuItem, DropdownMenuSeparator } from '@/components/ui'
import { formatRelative } from '@/lib/format'
import type { Attachment } from '@/types/models'
import { FileTypeIcon } from './FileTypeIcon'

export interface FileCardProps {
  file: Attachment
  /** Asks to delete (only offered when the API says `can.delete`). */
  onDelete?: (file: Attachment) => void
  /** Show where the file belongs ("Task: Login Screen"). */
  showSource?: boolean
}

/**
 * One file (Figma "Files"): icon, name, uploader, size and age, download button.
 * Links are the signed ones from the API (valid 30 minutes; the lists refresh them).
 * Images and PDFs also open in a new tab with `preview_url`.
 */
export function FileCard({ file, onDelete, showSource }: FileCardProps) {
  const canDelete = Boolean(onDelete && file.can?.delete)

  return (
    <article className="flex items-center gap-3 rounded-card border border-border bg-surface p-3">
      <FileTypeIcon type={file.type.value} />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium" title={file.name}>
          {file.preview_url ? (
            <a
              href={file.preview_url}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-primary hover:underline"
            >
              {file.name}
            </a>
          ) : (
            file.name
          )}
        </p>
        {file.uploaded_by && (
          <p className="truncate text-[11px] text-muted">By {file.uploaded_by.name}</p>
        )}
        <p className="truncate text-[11px] text-muted">
          {file.size_human}
          {file.created_at && ` • ${formatRelative(file.created_at)}`}
          {showSource &&
            file.source.title &&
            ` • ${file.source.type === 'task' ? 'Task: ' : ''}${file.source.title}`}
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

      {(file.preview_url || canDelete) && (
        <DropdownMenu
          trigger={
            <Button
              variant="ghost"
              size="icon"
              className="size-8"
              aria-label={`More actions for ${file.name}`}
            >
              <MoreVertical />
            </Button>
          }
        >
          {file.preview_url && (
            <DropdownMenuItem asChild>
              <a href={file.preview_url} target="_blank" rel="noopener noreferrer">
                <Eye /> Open preview
              </a>
            </DropdownMenuItem>
          )}
          {file.preview_url && canDelete && <DropdownMenuSeparator />}
          {canDelete && (
            <DropdownMenuItem icon={<Trash2 />} destructive onSelect={() => onDelete?.(file)}>
              Delete
            </DropdownMenuItem>
          )}
        </DropdownMenu>
      )}
    </article>
  )
}
