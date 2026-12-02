import {
  CornerUpLeft,
  MessageSquare,
  MoreHorizontal,
  Pencil,
  RotateCw,
  Trash2,
  X,
} from 'lucide-react'
import { useState } from 'react'
import type { ReactNode } from 'react'
import {
  Avatar,
  Button,
  DropdownMenu,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from '@/components/ui'
import { FileCard } from '@/features/files/components/FileCard'
import { formatTime } from '@/lib/format'
import { cn } from '@/lib/utils'
import type { UserSummary } from '@/types/models'
import { isPending } from '../cache'
import type { TimelineItem } from '../cache'
import type { Message } from '../types'
import { MessageComposer } from './MessageComposer'

export interface MessageItemProps {
  message: TimelineItem
  myId: number | undefined
  /** Show the author's photo and name (channels, and the first of a run in direct chats). */
  showAuthor: boolean
  /** People who can be @mentioned when editing. */
  mentionable: UserSummary[]
  /** "Seen" under my last message in a direct chat. */
  seen?: boolean
  onReply?: (message: Message) => void
  onEdit: (message: Message, body: string, mentionIds: number[]) => Promise<unknown>
  onDelete: (message: Message) => void
  onRetry?: (message: TimelineItem) => void
  onDiscard?: (message: TimelineItem) => void
}

/** One chat message: bubble, mentions, files, edited / sending / failed state and actions. */
export function MessageItem({
  message,
  myId,
  showAuthor,
  mentionable,
  seen,
  onReply,
  onEdit,
  onDelete,
  onRetry,
  onDiscard,
}: MessageItemProps) {
  const [editing, setEditing] = useState(false)
  const mine = message.author?.id === myId
  const pending = isPending(message) ? message.pending : null
  // Messages from the WebSocket have no `can`; the author may always edit / delete their own.
  const canEdit = !pending && (message.can?.update ?? mine) && Boolean(message.body)
  const canDelete = !pending && (message.can?.delete ?? mine)

  return (
    <div className={cn('group flex gap-2', mine && 'flex-row-reverse')}>
      <div className="w-8 shrink-0">
        {showAuthor && !mine && message.author && (
          <Avatar name={message.author.name} src={message.author.avatar_url} size="sm" />
        )}
      </div>

      <div className={cn('flex max-w-[75%] min-w-0 flex-col', mine ? 'items-end' : 'items-start')}>
        {showAuthor && !mine && message.author && (
          <p className="mb-0.5 text-[11px] font-medium text-muted">{message.author.name}</p>
        )}

        {editing ? (
          <div className="w-[min(32rem,70vw)]">
            <MessageComposer
              initialBody={message.body ?? ''}
              mentionable={mentionable}
              allowFiles={false}
              focusOnMount
              submitLabel="Save"
              onCancel={() => setEditing(false)}
              onSubmit={async ({ body, mentionIds }) => {
                await onEdit(message, body, mentionIds)
                setEditing(false)
              }}
            />
          </div>
        ) : (
          <div className={cn('flex items-end gap-1', mine && 'flex-row-reverse')}>
            <div
              className={cn(
                'rounded-2xl px-3 py-2 text-sm break-words whitespace-pre-wrap',
                mine
                  ? 'rounded-br-sm bg-primary text-white'
                  : 'rounded-bl-sm border border-border/70 bg-surface',
                pending === 'sending' && 'opacity-70',
                pending === 'failed' && 'bg-danger/90',
              )}
            >
              {message.body && (
                <MessageBody body={message.body} mentions={message.mentions ?? []} mine={mine} />
              )}
              {message.attachments && message.attachments.length > 0 && (
                <Attachments message={message} />
              )}
              {isPending(message) && (message.draft.files?.length ?? 0) > 0 && (
                <p className="mt-1 text-xs opacity-80">
                  Uploading {message.draft.files?.length} file(s)…
                </p>
              )}
            </div>

            {!pending && (canEdit || canDelete || onReply) && (
              <MessageActions
                message={message}
                canEdit={canEdit}
                canDelete={canDelete}
                onReply={onReply}
                onEdit={() => setEditing(true)}
                onDelete={() => onDelete(message)}
              />
            )}
          </div>
        )}

        <div
          className={cn(
            'mt-0.5 flex items-center gap-2 text-[10px] text-subtle',
            mine && 'flex-row-reverse',
          )}
        >
          {message.created_at && (
            <time dateTime={message.created_at}>{formatTime(message.created_at)}</time>
          )}
          {message.is_edited && <span>edited</span>}
          {pending === 'sending' && <span>Sending…</span>}
          {pending === 'failed' && (
            <span className="flex items-center gap-2 text-danger">
              Not sent
              <button
                type="button"
                className="flex items-center gap-0.5 underline"
                onClick={() => onRetry?.(message)}
              >
                <RotateCw className="size-3" aria-hidden /> Retry
              </button>
              <button
                type="button"
                className="flex items-center gap-0.5 underline"
                onClick={() => onDiscard?.(message)}
              >
                <X className="size-3" aria-hidden /> Discard
              </button>
            </span>
          )}
          {seen && <span className="text-primary">Seen</span>}
        </div>

        {!pending && onReply && (message.replies_count ?? 0) > 0 && (
          <button
            type="button"
            onClick={() => onReply(message)}
            className="mt-1 flex items-center gap-1 rounded-full bg-primary px-2.5 py-0.5 text-[11px] font-medium text-white hover:bg-primary-hover"
          >
            <MessageSquare className="size-3" aria-hidden />
            {message.replies_count} {message.replies_count === 1 ? 'reply' : 'replies'}
          </button>
        )}
      </div>
    </div>
  )
}

/** Text with @mentions highlighted (matched by the mentioned people's names). */
function MessageBody({
  body,
  mentions,
  mine,
}: {
  body: string
  mentions: UserSummary[]
  mine: boolean
}) {
  if (mentions.length === 0) return <>{body}</>
  const names = mentions.map((user) => user.name).sort((a, b) => b.length - a.length)
  const pattern = new RegExp(`(@(?:${names.map(escapeRegExp).join('|')}))`, 'g')
  const parts: ReactNode[] = body.split(pattern).map((part, index) =>
    index % 2 === 1 ? (
      <span
        key={index}
        className={cn(
          'rounded px-0.5 font-medium',
          mine ? 'bg-white/20' : 'bg-primary-soft text-primary',
        )}
      >
        {part}
      </span>
    ) : (
      part
    ),
  )
  return <>{parts}</>
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

/** Images inline (click opens the full image), other files as cards. */
function Attachments({ message }: { message: Message }) {
  const files = message.attachments ?? []
  const images = files.filter((file) => file.type.value === 'image' && file.preview_url)
  const others = files.filter((file) => !images.includes(file))

  return (
    <div className="mt-2 flex flex-col gap-2">
      {images.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {images.map((file) => (
            <a key={file.id} href={file.preview_url!} target="_blank" rel="noopener noreferrer">
              <img
                src={file.preview_url!}
                alt={file.name}
                loading="lazy"
                className="max-h-48 max-w-60 rounded-lg object-cover"
              />
            </a>
          ))}
        </div>
      )}
      {others.map((file) => (
        <div key={file.id} className="min-w-56 text-foreground">
          <FileCard file={file} />
        </div>
      ))}
    </div>
  )
}

function MessageActions({
  message,
  canEdit,
  canDelete,
  onReply,
  onEdit,
  onDelete,
}: {
  message: Message
  canEdit: boolean
  canDelete: boolean
  onReply?: (message: Message) => void
  onEdit: () => void
  onDelete: () => void
}) {
  return (
    <div className="opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100">
      <DropdownMenu
        trigger={
          <Button
            variant="ghost"
            size="icon"
            className="size-7 text-muted"
            aria-label="Message actions"
          >
            <MoreHorizontal />
          </Button>
        }
      >
        {onReply && (
          <DropdownMenuItem icon={<CornerUpLeft />} onSelect={() => onReply(message)}>
            Reply in thread
          </DropdownMenuItem>
        )}
        {canEdit && (
          <DropdownMenuItem icon={<Pencil />} onSelect={onEdit}>
            Edit
          </DropdownMenuItem>
        )}
        {canDelete && (
          <>
            {(onReply || canEdit) && <DropdownMenuSeparator />}
            <DropdownMenuItem icon={<Trash2 />} destructive onSelect={onDelete}>
              Delete
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenu>
    </div>
  )
}
