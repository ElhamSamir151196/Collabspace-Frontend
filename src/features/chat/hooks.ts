import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuthStore } from '@/features/auth/store'
import { chatApi } from './api'
import { bumpConversation, chatKeys, clearUnread, removeMessage, upsertMessage } from './cache'
import type { Timeline, TimelineItem } from './cache'
import type { Message, PendingMessage, SendMessageValues } from './types'

// ---------------------------------------------------------------------------
// Queries
// ---------------------------------------------------------------------------

/** Every chat of mine (inbox + project / team channels), most recent first. */
export function useConversations() {
  return useQuery({
    queryKey: chatKeys.conversations(),
    queryFn: () => chatApi.conversations({ per_page: 100 }),
  })
}

export function useConversation(id: number) {
  return useQuery({ queryKey: chatKeys.conversation(id), queryFn: () => chatApi.conversation(id) })
}

export function useUnreadCount(enabled = true) {
  return useQuery({
    queryKey: chatKeys.unread(),
    queryFn: chatApi.unreadCount,
    select: (data) => data.unread_count,
    enabled,
    // The WebSocket keeps it current; this is the safety net if it disconnects.
    refetchInterval: 5 * 60_000,
  })
}

/** The timeline, newest first, one page (30 messages) at a time going back in time. */
export function useMessages(conversationId: number) {
  return useInfiniteQuery({
    queryKey: chatKeys.messages(conversationId),
    queryFn: ({ pageParam }) => chatApi.messages(conversationId, pageParam),
    initialPageParam: null as string | null,
    getNextPageParam: (page) => page.pagination.next_cursor,
    // Real-time events keep it fresh while it's on screen.
    staleTime: Infinity,
  })
}

export function useReplies(messageId: number | null) {
  return useQuery({
    queryKey: chatKeys.replies(messageId ?? 0),
    queryFn: () => chatApi.replies(messageId!),
    enabled: messageId !== null,
    staleTime: Infinity,
  })
}

// ---------------------------------------------------------------------------
// Mutations
// ---------------------------------------------------------------------------

let nextTempId = -1

/**
 * Optimistic send: the message shows at once ("sending"), is replaced by the real one
 * when the API answers, or stays marked "failed" with a retry.
 */
export function useSendMessage(conversationId: number) {
  const client = useQueryClient()
  const me = useAuthStore((state) => state.user)

  const setPending = (tempId: number, change: (item: PendingMessage) => TimelineItem | null) =>
    client.setQueryData<Timeline>(chatKeys.messages(conversationId), (timeline) =>
      timeline
        ? {
            ...timeline,
            pages: timeline.pages.map((page) => ({
              ...page,
              items: page.items.flatMap((item) =>
                item.id === tempId && 'pending' in item ? (change(item) ?? []) : [item],
              ),
            })),
          }
        : timeline,
    )

  return useMutation({
    mutationFn: ({ values }: { values: SendMessageValues; tempId?: number }) =>
      chatApi.send(conversationId, values),

    onMutate: ({ values, tempId }) => {
      // Thread replies show in the thread after the API answers (they're short-lived).
      if (values.parent_id) return { tempId: undefined }
      if (tempId !== undefined) {
        setPending(tempId, (item) => ({ ...item, pending: 'sending' }))
        return { tempId }
      }
      const id = nextTempId--
      const pending: PendingMessage = {
        id,
        conversation_id: conversationId,
        parent_id: null,
        body: values.body ?? null,
        author: me
          ? {
              id: me.id,
              name: me.name,
              avatar_url: me.avatar_url,
              job_title: me.job_title,
              availability_status: me.availability_status,
              last_seen_at: me.last_seen_at,
            }
          : null,
        mentions: [],
        attachments: [],
        replies_count: 0,
        is_edited: false,
        edited_at: null,
        created_at: new Date().toISOString(),
        pending: 'sending',
        draft: values,
      }
      client.setQueryData<Timeline>(chatKeys.messages(conversationId), (timeline) =>
        timeline
          ? {
              ...timeline,
              pages: timeline.pages.map((page, index) =>
                index === 0 ? { ...page, items: [pending, ...page.items] } : page,
              ),
            }
          : timeline,
      )
      return { tempId: id }
    },

    onSuccess: ({ data }, _variables, context) => {
      if (context?.tempId !== undefined) setPending(context.tempId, () => null)
      upsertMessage(client, data)
      bumpConversation(client, data, me?.id)
    },

    onError: (_error, _variables, context) => {
      if (context?.tempId !== undefined) {
        setPending(context.tempId, (item) => ({ ...item, pending: 'failed' }))
      }
    },
  })
}

/** Drops a failed message the user chose not to retry. */
export function useDiscardPending(conversationId: number) {
  const client = useQueryClient()
  return (tempId: number) =>
    client.setQueryData<Timeline>(chatKeys.messages(conversationId), (timeline) =>
      timeline
        ? {
            ...timeline,
            pages: timeline.pages.map((page) => ({
              ...page,
              items: page.items.filter((item) => item.id !== tempId),
            })),
          }
        : timeline,
    )
}

export function useEditMessage() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: ({
      message,
      body,
      mentionIds,
    }: {
      message: Message
      body: string
      mentionIds: number[]
    }) => chatApi.update(message.id, { body, mention_ids: mentionIds }),
    onSuccess: ({ data }) => upsertMessage(client, data),
  })
}

export function useDeleteMessage() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (message: Message) => chatApi.delete(message.id),
    onSuccess: (_result, message) =>
      removeMessage(client, {
        id: message.id,
        conversation_id: message.conversation_id,
        parent_id: message.parent_id,
      }),
  })
}

/** Read receipt + clears the chat's unread count and the navigation badge. */
export function useMarkRead(conversationId: number) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (messageId?: number) => chatApi.markRead(conversationId, messageId),
    onMutate: () => clearUnread(client, conversationId),
  })
}

export function useStartDirectChat() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (userId: number) => chatApi.startDirect(userId),
    onSuccess: () => void client.invalidateQueries({ queryKey: chatKeys.conversations() }),
  })
}
