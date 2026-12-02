import { ArrowLeft, Hash } from 'lucide-react'
import { Fragment, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router'
import {
  Avatar,
  Badge,
  Button,
  ConfirmDialog,
  ErrorState,
  Skeleton,
  Spinner,
} from '@/components/ui'
import { useCurrentUser } from '@/features/auth/hooks'
import { useProjectMembers } from '@/features/projects/hooks'
import { useIsOnline } from '@/features/realtime/presence'
import { formatDay } from '@/lib/format'
import { notify } from '@/lib/notify'
import { isPending, useActiveChatStore } from '../cache'
import type { TimelineItem } from '../cache'
import { MessageComposer } from '../components/MessageComposer'
import { MessageItem } from '../components/MessageItem'
import { ThreadModal } from '../components/ThreadModal'
import {
  useConversation,
  useDeleteMessage,
  useDiscardPending,
  useEditMessage,
  useMarkRead,
  useMessages,
  useSendMessage,
} from '../hooks'
import type { Conversation, Message } from '../types'

/** /chats/:id — one chat: header, timeline (live), composer, threads. */
export function ConversationPage() {
  const { id } = useParams()
  const conversationId = Number(id)
  const chat = useConversation(conversationId)

  // This chat is on screen: its new messages are not "unread".
  useEffect(() => {
    useActiveChatStore.setState({ conversationId })
    return () => useActiveChatStore.setState({ conversationId: null })
  }, [conversationId])

  if (chat.error) {
    return (
      <div className="flex h-full items-center justify-center rounded-card border border-border/60 bg-surface">
        <ErrorState error={chat.error} onRetry={() => void chat.refetch()} />
      </div>
    )
  }
  if (!chat.data) {
    return <Skeleton className="h-full w-full rounded-card" />
  }
  // A new key per chat resets scroll, drafts and threads when switching chats.
  return <ChatView key={conversationId} chat={chat.data} />
}

function ChatView({ chat }: { chat: Conversation }) {
  const me = useCurrentUser()
  const messages = useMessages(chat.id)
  const send = useSendMessage(chat.id)
  const edit = useEditMessage()
  const remove = useDeleteMessage()
  const discard = useDiscardPending(chat.id)
  const { mutate: markRead } = useMarkRead(chat.id)
  const [thread, setThread] = useState<Message | null>(null)
  const [deleting, setDeleting] = useState<Message | null>(null)

  const isDirect = chat.type.value === 'direct'
  const members = useProjectMembers(chat.project?.slug ?? '', !isDirect && Boolean(chat.project))
  const mentionable = (isDirect ? (chat.with ? [chat.with] : []) : (members.data ?? [])).filter(
    (user) => user.id !== me?.id,
  )

  // Newest first from the API → oldest first on screen.
  const items: TimelineItem[] = (messages.data?.pages ?? []).flatMap((page) => page.items).reverse()
  const latestRealId = [...items].reverse().find((item) => !isPending(item))?.id

  // Read receipt when the chat opens and whenever a newer message arrives.
  const lastMarked = useRef<number | undefined>(undefined)
  useEffect(() => {
    if (latestRealId === undefined || latestRealId === lastMarked.current) return
    if (document.visibilityState !== 'visible') return
    lastMarked.current = latestRealId
    markRead(latestRealId)
  }, [latestRealId, markRead, lastMarked])

  // Direct chats: "Seen" under my latest message the other person has read.
  const otherRead =
    chat.read_receipts?.find((receipt) => receipt.user_id !== me?.id)?.last_read_message_id ?? 0
  const lastSeenMineId = [...items]
    .reverse()
    .find((item) => !isPending(item) && item.author?.id === me?.id && item.id <= otherRead)?.id

  const scroller = useScrollAnchoring(items)

  return (
    <div className="flex h-full flex-col overflow-hidden rounded-card border border-border/60 bg-surface shadow-card">
      <ChatHeader chat={chat} />

      <div
        ref={scroller}
        className="min-h-0 flex-1 overflow-y-auto bg-background/60 px-4 py-4"
        aria-live="polite"
      >
        {messages.error && !messages.data ? (
          <ErrorState error={messages.error} onRetry={() => void messages.refetch()} />
        ) : !messages.data ? (
          <div className="flex h-full items-center justify-center">
            <Spinner label="Loading messages" />
          </div>
        ) : (
          <>
            {messages.hasNextPage && (
              <div className="mb-4 flex justify-center">
                <Button
                  variant="secondary"
                  size="sm"
                  loading={messages.isFetchingNextPage}
                  onClick={() => void messages.fetchNextPage()}
                >
                  Load older messages
                </Button>
              </div>
            )}
            {items.length === 0 && (
              <p className="py-10 text-center text-sm text-muted">
                No messages yet. Say hello{isDirect && chat.with ? ` to ${chat.with.name}` : ''}!
              </p>
            )}
            <ol className="flex flex-col gap-3">
              {items.map((message, index) => {
                const previous = items[index - 1]
                const day = message.created_at ? formatDay(message.created_at) : ''
                const newDay = !previous?.created_at || formatDay(previous.created_at) !== day
                const sameAuthor = previous?.author?.id === message.author?.id && !newDay
                return (
                  <Fragment key={message.id}>
                    {newDay && day && (
                      <li className="my-2 text-center text-[11px] text-subtle" aria-hidden>
                        {day}
                      </li>
                    )}
                    <li>
                      <MessageItem
                        message={message}
                        myId={me?.id}
                        showAuthor={!isDirect && !sameAuthor}
                        mentionable={mentionable}
                        seen={isDirect && message.id === lastSeenMineId}
                        onReply={setThread}
                        onEdit={(target, body, mentionIds) =>
                          edit.mutateAsync({ message: target, body, mentionIds })
                        }
                        onDelete={setDeleting}
                        onRetry={(failed) =>
                          isPending(failed) &&
                          send.mutate({ values: failed.draft, tempId: failed.id })
                        }
                        onDiscard={(failed) => discard(failed.id)}
                      />
                    </li>
                  </Fragment>
                )
              })}
            </ol>
          </>
        )}
      </div>

      <div className="border-t border-border p-3">
        <MessageComposer
          mentionable={mentionable}
          // Optimistic: the message shows at once, so the box clears without waiting.
          onSubmit={({ body, mentionIds, files }) =>
            send.mutate({
              values: {
                body: body || null,
                mention_ids: mentionIds.length > 0 ? mentionIds : undefined,
                files: files.length > 0 ? files : undefined,
              },
            })
          }
        />
      </div>

      <ThreadModal
        parent={thread}
        chat={chat}
        mentionable={mentionable}
        onClose={() => setThread(null)}
      />
      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(open) => !open && setDeleting(null)}
        title="Delete message?"
        description="It will be removed for everyone in this chat, with its replies and files."
        confirmLabel="Delete"
        destructive
        loading={remove.isPending}
        onConfirm={() =>
          deleting &&
          remove.mutate(deleting, {
            onSuccess: () => notify.success('Message deleted.'),
            onSettled: () => setDeleting(null),
          })
        }
      />
    </div>
  )
}

function ChatHeader({ chat }: { chat: Conversation }) {
  const online = useIsOnline(chat.with?.id)
  const isDirect = chat.type.value === 'direct'

  return (
    <header className="flex items-center gap-3 border-b border-border px-4 py-3">
      <Link
        to="/chats"
        className="rounded-lg p-1 text-muted hover:bg-surface-muted md:hidden"
        aria-label="Back to chats"
      >
        <ArrowLeft className="size-5" />
      </Link>
      {isDirect ? (
        <>
          <Avatar name={chat.name ?? '?'} src={chat.with?.avatar_url} size="md" online={online} />
          <div className="min-w-0">
            <h2 className="truncate font-semibold">
              {chat.with ? (
                <Link to={`/users/${chat.with.id}`} className="hover:text-primary hover:underline">
                  {chat.name}
                </Link>
              ) : (
                chat.name
              )}
            </h2>
            <p className="truncate text-xs text-muted">
              {online ? 'Online' : (chat.with?.job_title ?? '')}
            </p>
          </div>
        </>
      ) : (
        <>
          <span className="rounded-lg bg-primary-soft p-2 text-primary" aria-hidden>
            <Hash className="size-4" />
          </span>
          <div className="min-w-0">
            <h2 className="truncate font-semibold">{chat.name}</h2>
            <p className="flex items-center gap-2 truncate text-xs text-muted">
              {chat.project && (
                <Link
                  to={`/projects/${chat.project.slug}`}
                  className="hover:text-primary hover:underline"
                >
                  {chat.project.name}
                </Link>
              )}
              {chat.team && (
                <Badge
                  className="text-secondary"
                  style={{ backgroundColor: chat.team.color ?? undefined }}
                >
                  {chat.team.name}
                </Badge>
              )}
            </p>
          </div>
        </>
      )}
    </header>
  )
}

/**
 * Keeps the timeline where the reader expects it:
 * - opens at the newest message;
 * - a new message scrolls down only if the reader was already near the bottom;
 * - "Load older" keeps the messages in view in place (the content grows above them).
 */
function useScrollAnchoring(items: TimelineItem[]) {
  const ref = useRef<HTMLDivElement>(null)
  const firstId = items[0]?.id
  const lastId = items[items.length - 1]?.id
  const previous = useRef({ firstId, lastId, height: 0, nearBottom: true })

  // Remember, before React paints new items, whether the reader was at the bottom.
  useEffect(() => {
    const element = ref.current
    if (!element) return
    const onScroll = () => {
      previous.current.nearBottom =
        element.scrollHeight - element.scrollTop - element.clientHeight < 120
    }
    element.addEventListener('scroll', onScroll, { passive: true })
    return () => element.removeEventListener('scroll', onScroll)
  }, [])

  useLayoutEffect(() => {
    const element = ref.current
    if (!element) return
    const before = previous.current
    if (before.firstId !== firstId && before.lastId === lastId && before.height > 0) {
      // Older messages were added on top: keep the same messages under the reader's eyes.
      element.scrollTop += element.scrollHeight - before.height
    } else if (before.lastId !== lastId && (before.nearBottom || before.height === 0)) {
      element.scrollTop = element.scrollHeight
    }
    previous.current = { ...before, firstId, lastId, height: element.scrollHeight }
  }, [firstId, lastId])

  return ref
}
