import { MessageSquarePlus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { NavLink, useNavigate, useParams } from 'react-router'
import { Button, ConfirmDialog, ErrorState, Skeleton } from '@/components/ui'
import { formatRelative } from '@/lib/format'
import { notify } from '@/lib/notify'
import { cn } from '@/lib/utils'
import { useAiConversations, useDeleteAiConversation } from '../hooks'
import type { AiConversation } from '../types'

/** My saved chats with the assistant, plus "New chat". */
export function AiChatList({ onNavigate }: { onNavigate?: () => void }) {
  const chats = useAiConversations()
  const remove = useDeleteAiConversation()
  const navigate = useNavigate()
  const { id } = useParams()
  const [deleting, setDeleting] = useState<AiConversation | null>(null)

  const confirmDelete = () => {
    if (!deleting) return
    const target = deleting
    // Leave the chat first: its page would otherwise ask for it again (404).
    if (Number(id) === target.id) void navigate('/ai', { replace: true })
    remove.mutate(target.id, {
      onSuccess: ({ message }) => {
        notify.success(message ?? 'Chat deleted.')
        setDeleting(null)
      },
    })
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <Button
        variant="secondary"
        className="mb-3"
        onClick={() => {
          void navigate('/ai')
          onNavigate?.()
        }}
      >
        <MessageSquarePlus /> New chat
      </Button>

      <h2 className="mb-2 px-1 text-xs font-medium text-muted">Recent chats</h2>
      <div className="-mx-1 min-h-0 flex-1 overflow-y-auto px-1">
        {chats.error && !chats.data ? (
          <ErrorState error={chats.error} onRetry={() => void chats.refetch()} />
        ) : !chats.data ? (
          <div className="space-y-2">
            {Array.from({ length: 4 }, (_, index) => (
              <Skeleton key={index} className="h-12 w-full" />
            ))}
          </div>
        ) : chats.data.items.length === 0 ? (
          <p className="px-1 py-4 text-xs text-muted">
            Your chats with the assistant show up here.
          </p>
        ) : (
          <ul className="space-y-1">
            {chats.data.items.map((chat) => (
              <li key={chat.id} className="group relative">
                <NavLink
                  to={`/ai/${chat.id}`}
                  onClick={onNavigate}
                  className={({ isActive }) =>
                    cn(
                      'block rounded-lg px-3 py-2 pe-9 hover:bg-surface-muted',
                      isActive && 'bg-primary-soft text-primary',
                    )
                  }
                >
                  <span className="block truncate text-sm font-medium">{chat.title}</span>
                  <span className="block truncate text-xs text-muted">
                    {chat.last_message_at ? formatRelative(chat.last_message_at) : ''}
                  </span>
                </NavLink>
                <button
                  type="button"
                  onClick={() => setDeleting(chat)}
                  aria-label={`Delete chat “${chat.title}”`}
                  className="absolute inset-y-0 end-1 my-auto inline-flex size-7 items-center justify-center rounded text-muted opacity-0 group-focus-within:opacity-100 group-hover:opacity-100 hover:text-danger focus-visible:opacity-100"
                >
                  <Trash2 className="size-3.5" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(open) => !open && setDeleting(null)}
        title="Delete chat"
        description={deleting && `Delete “${deleting.title}” and all its messages?`}
        confirmLabel="Delete"
        destructive
        loading={remove.isPending}
        onConfirm={confirmDelete}
      />
    </div>
  )
}
