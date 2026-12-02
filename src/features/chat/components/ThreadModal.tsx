import { Modal, Spinner } from '@/components/ui'
import { useCurrentUser } from '@/features/auth/hooks'
import type { UserSummary } from '@/types/models'
import { useDeleteMessage, useEditMessage, useReplies, useSendMessage } from '../hooks'
import type { Conversation, Message } from '../types'
import { MessageComposer } from './MessageComposer'
import { MessageItem } from './MessageItem'

/**
 * A message's thread (Figma "#Screen edit"): the message, its replies (one level deep,
 * oldest first) and a box to reply. Replies arrive live like any message.
 */
export function ThreadModal({
  parent,
  chat,
  mentionable,
  onClose,
}: {
  parent: Message | null
  chat: Conversation
  mentionable: UserSummary[]
  onClose: () => void
}) {
  const me = useCurrentUser()
  const replies = useReplies(parent?.id ?? null)
  const send = useSendMessage(chat.id)
  const edit = useEditMessage()
  const remove = useDeleteMessage()

  return (
    <Modal
      open={parent !== null}
      onOpenChange={(open) => !open && onClose()}
      title={`Thread in ${chat.name ?? 'chat'}`}
      size="lg"
      footer={
        parent && (
          <div className="w-full">
            <MessageComposer
              mentionable={mentionable}
              allowFiles
              placeholder="Reply…"
              focusOnMount
              onSubmit={({ body, mentionIds, files }) =>
                send.mutateAsync({
                  values: {
                    body: body || null,
                    parent_id: parent.id,
                    mention_ids: mentionIds.length > 0 ? mentionIds : undefined,
                    files: files.length > 0 ? files : undefined,
                  },
                })
              }
            />
          </div>
        )
      }
    >
      {parent && (
        <div className="flex flex-col gap-4">
          <div className="rounded-lg bg-surface-muted/60 p-3">
            <MessageItem
              message={parent}
              myId={me?.id}
              showAuthor
              mentionable={mentionable}
              onEdit={(target, body, mentionIds) =>
                edit.mutateAsync({ message: target, body, mentionIds })
              }
              onDelete={(target) => remove.mutate(target, { onSuccess: onClose })}
            />
          </div>

          {replies.isPending ? (
            <div className="flex justify-center py-4">
              <Spinner label="Loading replies" />
            </div>
          ) : (replies.data?.items.length ?? 0) === 0 ? (
            <p className="text-center text-sm text-muted">No replies yet. Start the thread.</p>
          ) : (
            <ol className="flex flex-col gap-3" aria-live="polite">
              {replies.data?.items.map((reply) => (
                <li key={reply.id}>
                  <MessageItem
                    message={reply}
                    myId={me?.id}
                    showAuthor
                    mentionable={mentionable}
                    onEdit={(target, body, mentionIds) =>
                      edit.mutateAsync({ message: target, body, mentionIds })
                    }
                    onDelete={(target) => remove.mutate(target)}
                  />
                </li>
              ))}
            </ol>
          )}
        </div>
      )}
    </Modal>
  )
}
