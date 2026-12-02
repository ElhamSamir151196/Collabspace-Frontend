import type { IsoDateTime } from '@/types/api'

/** App\Enums\NotificationKind */
export type NotificationKind =
  | 'added_to_project'
  | 'added_to_team'
  | 'task_assigned'
  | 'task_status_changed'
  | 'task_due_soon'
  | 'mentioned'
  | 'meeting_invited'
  | 'meeting_rescheduled'
  | 'meeting_cancelled'
  | 'meeting_reminder'

/** What the notification opens. */
export type NotificationTarget =
  | { type: 'project'; id: number; project_slug: string }
  | { type: 'task'; id: number; project_slug: string }
  | { type: 'team'; id: number }
  | { type: 'meeting'; id: number; start_at?: IsoDateTime }
  | { type: 'message'; id: number; conversation_id: number; parent_id: number | null }

/** NotificationResource — the same shape is pushed live on App.Models.User.{id}. */
export interface AppNotification {
  /** UUID */
  id: string
  kind: NotificationKind
  title: string | null
  message: string | null
  target: NotificationTarget | null
  actor: { id: number; name: string; avatar_url: string | null } | null
  read_at: IsoDateTime | null
  created_at: IsoDateTime | null
}

export interface NotificationListParams {
  unread?: boolean
  kind?: NotificationKind
  page?: number
  per_page?: number
}
