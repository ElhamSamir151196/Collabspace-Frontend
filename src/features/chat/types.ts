import type { EnumValue, IsoDateTime } from '@/types/api'
import type { Attachment, ProjectRef, TeamRef, UserSummary } from '@/types/models'

/** App\Enums\ConversationType: 1:1 inbox, project "Public Channel", team channel. */
export type ConversationType = 'direct' | 'project' | 'team'

/** ConversationResource */
export interface Conversation {
  id: number
  type: EnumValue<ConversationType>
  /** The other person's name for direct chats; the channel name otherwise. */
  name: string | null
  /** The other person (direct chats). */
  with?: UserSummary | null
  project?: ProjectRef | null
  team?: TeamRef | null
  last_message?: {
    id: number
    body: string | null
    author: { id: number; name: string; avatar_url: string | null } | null
    created_at: IsoDateTime | null
  } | null
  unread_count?: number
  /** Direct chats: how far each of the two people has read. */
  read_receipts?: { user_id: number; last_read_message_id: number | null }[]
  last_message_at: IsoDateTime | null
  created_at: IsoDateTime | null
}

/** MessageResource */
export interface Message {
  id: number
  conversation_id: number
  /** Set on thread replies (one level deep). */
  parent_id: number | null
  body: string | null
  author?: UserSummary | null
  mentions?: UserSummary[]
  attachments?: Attachment[]
  replies_count?: number
  is_edited: boolean
  edited_at: IsoDateTime | null
  /** Missing on messages that arrive over the WebSocket (no user while broadcasting). */
  can?: { update: boolean; delete: boolean }
  created_at: IsoDateTime | null
}

/** A message shown before the API confirmed it (optimistic send). */
export interface PendingMessage extends Message {
  /** Negative id until the API returns the real one. */
  pending: 'sending' | 'failed'
  /** What to send again on "Retry". */
  draft: SendMessageValues
}

export interface SendMessageValues {
  body?: string | null
  parent_id?: number | null
  mention_ids?: number[]
  files?: File[]
}

// Real-time payloads (routes/channels.php, app/Events/Chat)
export interface MessageEvent {
  message: Message
}
export interface MessageDeletedEvent {
  id: number
  conversation_id: number
  parent_id: number | null
}
export interface ConversationReadEvent {
  conversation_id: number
  user_id: number
  last_read_message_id: number | null
}
