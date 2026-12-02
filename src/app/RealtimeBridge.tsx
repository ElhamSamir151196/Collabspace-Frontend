import { useQueryClient } from '@tanstack/react-query'
import { useEffect } from 'react'
import { useNavigate } from 'react-router'
import { useAuthStore } from '@/features/auth/store'
import { bumpConversation, chatKeys, removeMessage, upsertMessage } from '@/features/chat/cache'
import { useConversations } from '@/features/chat/hooks'
import type {
  Conversation,
  ConversationReadEvent,
  MessageDeletedEvent,
  MessageEvent,
} from '@/features/chat/types'
import { addLiveNotification } from '@/features/notifications/hooks'
import { notificationLink } from '@/features/notifications/links'
import type { AppNotification } from '@/features/notifications/types'
import { usePresenceStore } from '@/features/realtime/presence'
import { connectEcho, getEcho, realtimeEnabled } from '@/lib/echo'
import { notify } from '@/lib/notify'
import type { Paginated } from '@/types/api'

interface OnlineMember {
  id: number
  name: string
  avatar_url: string | null
}

/**
 * Live updates for the signed-in user (rendered once, in the app layout):
 * - presence "online": who is connected (green dots)
 * - private conversation.{id} for each of my chats: messages and read receipts
 * - private App.Models.User.{id}: notifications (toast + bell), and a direct chat that
 *   isn't in my list yet
 * Every event updates the TanStack Query cache directly; nothing is refetched.
 */
export function RealtimeBridge() {
  const user = useAuthStore((state) => state.user)
  const client = useQueryClient()
  const navigate = useNavigate()
  const conversations = useConversations()
  const conversationIds = (conversations.data?.items ?? []).map((item) => item.id).join(',')

  // Connection, presence and the personal channel.
  useEffect(() => {
    if (!realtimeEnabled || !user) return
    const echo = connectEcho()
    if (!echo) return
    const presence = usePresenceStore.getState()

    echo
      .join('online')
      .here((members: OnlineMember[]) => presence.setAll(members.map((member) => member.id)))
      .joining((member: OnlineMember) => presence.join(member.id))
      .leaving((member: OnlineMember) => presence.leave(member.id))

    echo
      .private(`App.Models.User.${user.id}`)
      // Laravel notifications (database + broadcast): same shape as GET /notifications.
      .notification((notification: AppNotification) => {
        addLiveNotification(client, notification)
        const link = notificationLink(notification.target)
        notify.message(notification.title ?? 'New notification', {
          description: notification.message ?? undefined,
          action: link ? { label: 'Open', onClick: () => void navigate(link) } : undefined,
        })
      })
      .listen('.message.sent', ({ message }: MessageEvent) => {
        const list = client.getQueryData<Paginated<Conversation>>(chatKeys.conversations())
        // Known chats are handled by their own channel below; a new one needs the list again.
        if (!list?.items.some((item) => item.id === message.conversation_id)) {
          void client.invalidateQueries({ queryKey: chatKeys.conversations() })
          void client.invalidateQueries({ queryKey: chatKeys.unread() })
        }
      })

    return () => {
      echo.leave('online')
      echo.leave(`App.Models.User.${user.id}`)
      usePresenceStore.getState().clear()
    }
  }, [user, client, navigate])

  // One channel per chat in my list; follows the list as chats appear or disappear.
  useEffect(() => {
    const echo = getEcho()
    if (!echo || !user || conversationIds === '') return
    const ids = conversationIds.split(',').map(Number)

    for (const id of ids) {
      echo
        .private(`conversation.${id}`)
        .listen('.message.sent', ({ message }: MessageEvent) => {
          upsertMessage(client, message)
          bumpConversation(client, message, user.id)
        })
        .listen('.message.updated', ({ message }: MessageEvent) => upsertMessage(client, message))
        .listen('.message.deleted', (event: MessageDeletedEvent) => removeMessage(client, event))
        .listen('.conversation.read', (event: ConversationReadEvent) =>
          client.setQueryData<Conversation>(chatKeys.conversation(event.conversation_id), (chat) =>
            chat?.read_receipts
              ? {
                  ...chat,
                  read_receipts: chat.read_receipts.map((receipt) =>
                    receipt.user_id === event.user_id
                      ? { ...receipt, last_read_message_id: event.last_read_message_id }
                      : receipt,
                  ),
                }
              : chat,
          ),
        )
    }

    return () => {
      for (const id of ids) echo.leave(`conversation.${id}`)
    }
  }, [conversationIds, user, client])

  return null
}
