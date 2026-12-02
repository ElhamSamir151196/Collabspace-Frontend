import type { InfiniteData, QueryClient } from '@tanstack/react-query'
import { create } from 'zustand'
import type { Paginated } from '@/types/api'
import type { Conversation, Message, MessageDeletedEvent, PendingMessage } from './types'

/**
 * Cache keys and the helpers that apply a message change (from our own request or from
 * a WebSocket event) to the cached chat data, so nothing has to be refetched.
 */
export const chatKeys = {
  all: ['chat'] as const,
  conversations: () => [...chatKeys.all, 'conversations'] as const,
  conversation: (id: number) => [...chatKeys.all, 'conversation', id] as const,
  messages: (conversationId: number) => [...chatKeys.all, 'messages', conversationId] as const,
  replies: (messageId: number) => [...chatKeys.all, 'replies', messageId] as const,
  unread: () => [...chatKeys.all, 'unread'] as const,
}

export type TimelineItem = Message | PendingMessage
export type Timeline = InfiniteData<Paginated<TimelineItem>, string | null>

/** The chat open on screen; its new messages don't count as unread. */
export const useActiveChatStore = create<{ conversationId: number | null }>()(() => ({
  conversationId: null,
}))

export function isPending(message: TimelineItem): message is PendingMessage {
  return 'pending' in message
}

/** Adds a new message or replaces an existing one (same id) wherever it is cached. */
export function upsertMessage(client: QueryClient, message: Message) {
  if (message.parent_id === null) {
    client.setQueryData<Timeline>(chatKeys.messages(message.conversation_id), (timeline) => {
      if (!timeline) return timeline
      const exists = timeline.pages.some((page) =>
        page.items.some((item) => item.id === message.id),
      )
      const pages = timeline.pages.map((page, index) => {
        if (exists) {
          return {
            ...page,
            items: page.items.map((item) =>
              item.id === message.id
                ? {
                    ...item,
                    ...message,
                    replies_count: message.replies_count ?? item.replies_count,
                  }
                : item,
            ),
          }
        }
        // Newest first: a new message goes at the top of the first page.
        return index === 0 ? { ...page, items: [message, ...page.items] } : page
      })
      return { ...timeline, pages }
    })
    return
  }

  // A thread reply: add it to the open thread and bump the parent's reply count.
  client.setQueryData<Paginated<Message>>(chatKeys.replies(message.parent_id), (page) => {
    if (!page) return page
    const exists = page.items.some((item) => item.id === message.id)
    return {
      ...page,
      items: exists
        ? page.items.map((item) => (item.id === message.id ? { ...item, ...message } : item))
        : [...page.items, message],
    }
  })
  changeRepliesCount(client, message.conversation_id, message.parent_id, +1, message.id)
}

const countedReplies = new Set<number>()

/** +1 / -1 on a parent's reply count (each reply counted once, even if it arrives twice). */
function changeRepliesCount(
  client: QueryClient,
  conversationId: number,
  parentId: number,
  delta: number,
  replyId: number,
) {
  if (delta > 0) {
    if (countedReplies.has(replyId)) return
    countedReplies.add(replyId)
  }
  client.setQueryData<Timeline>(chatKeys.messages(conversationId), (timeline) =>
    timeline
      ? {
          ...timeline,
          pages: timeline.pages.map((page) => ({
            ...page,
            items: page.items.map((item) =>
              item.id === parentId
                ? { ...item, replies_count: Math.max(0, (item.replies_count ?? 0) + delta) }
                : item,
            ),
          })),
        }
      : timeline,
  )
}

export function removeMessage(client: QueryClient, event: MessageDeletedEvent) {
  if (event.parent_id === null) {
    client.setQueryData<Timeline>(chatKeys.messages(event.conversation_id), (timeline) =>
      timeline
        ? {
            ...timeline,
            pages: timeline.pages.map((page) => ({
              ...page,
              items: page.items.filter((item) => item.id !== event.id),
            })),
          }
        : timeline,
    )
    client.removeQueries({ queryKey: chatKeys.replies(event.id) })
    return
  }
  let removed = false
  client.setQueryData<Paginated<Message>>(chatKeys.replies(event.parent_id), (page) => {
    if (!page) return page
    removed = page.items.some((item) => item.id === event.id)
    return { ...page, items: page.items.filter((item) => item.id !== event.id) }
  })
  if (removed || !client.getQueryData(chatKeys.replies(event.parent_id))) {
    changeRepliesCount(client, event.conversation_id, event.parent_id, -1, event.id)
  }
}

/**
 * Moves a chat to the top of the list with its new last message, and counts it as
 * unread when it is not the chat on screen and not my own message.
 */
export function bumpConversation(client: QueryClient, message: Message, myId: number | undefined) {
  // Replies don't change the chat's last message (the API lists top-level messages).
  if (message.parent_id !== null) return
  const unread =
    message.author?.id !== myId &&
    useActiveChatStore.getState().conversationId !== message.conversation_id

  let known = false
  client.setQueryData<Paginated<Conversation>>(chatKeys.conversations(), (page) => {
    if (!page) return page
    const current = page.items.find((item) => item.id === message.conversation_id)
    if (!current) return page
    known = true
    const updated: Conversation = {
      ...current,
      last_message: {
        id: message.id,
        body: message.body,
        author: message.author
          ? {
              id: message.author.id,
              name: message.author.name,
              avatar_url: message.author.avatar_url,
            }
          : null,
        created_at: message.created_at,
      },
      last_message_at: message.created_at,
      unread_count: (current.unread_count ?? 0) + (unread ? 1 : 0),
    }
    return { ...page, items: [updated, ...page.items.filter((item) => item.id !== current.id)] }
  })
  // A brand-new direct chat: load the list again to get it.
  if (!known) void client.invalidateQueries({ queryKey: chatKeys.conversations() })

  if (unread) {
    client.setQueryData<{ unread_count: number }>(chatKeys.unread(), (data) =>
      data ? { unread_count: data.unread_count + 1 } : data,
    )
  }
}

/** After reading a chat: its unread count is 0 and the badge goes down by as much. */
export function clearUnread(client: QueryClient, conversationId: number) {
  let cleared = 0
  client.setQueryData<Paginated<Conversation>>(chatKeys.conversations(), (page) => {
    if (!page) return page
    return {
      ...page,
      items: page.items.map((item) => {
        if (item.id !== conversationId) return item
        cleared = item.unread_count ?? 0
        return { ...item, unread_count: 0 }
      }),
    }
  })
  if (cleared > 0) {
    client.setQueryData<{ unread_count: number }>(chatKeys.unread(), (data) =>
      data ? { unread_count: Math.max(0, data.unread_count - cleared) } : data,
    )
  }
}
