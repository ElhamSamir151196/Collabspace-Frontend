import {
  AtSign,
  Bell,
  CalendarClock,
  CalendarX,
  CalendarPlus,
  Check,
  ClipboardCheck,
  ClipboardList,
  FolderPlus,
  Hourglass,
  Trash2,
  Users,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { Link } from 'react-router'
import { Avatar, Button } from '@/components/ui'
import { formatRelative } from '@/lib/format'
import { cn } from '@/lib/utils'
import { notificationLink } from '../links'
import type { AppNotification, NotificationKind } from '../types'

const ICONS: Record<NotificationKind, LucideIcon> = {
  added_to_project: FolderPlus,
  added_to_team: Users,
  task_assigned: ClipboardList,
  task_status_changed: ClipboardCheck,
  task_due_soon: Hourglass,
  mentioned: AtSign,
  meeting_invited: CalendarPlus,
  meeting_rescheduled: CalendarClock,
  meeting_cancelled: CalendarX,
  meeting_reminder: Bell,
}

export interface NotificationItemProps {
  notification: AppNotification
  /** Called when the item is opened (to mark it read and close a popover). */
  onOpen: (notification: AppNotification) => void
  onMarkRead?: (notification: AppNotification) => void
  onDelete?: (notification: AppNotification) => void
  compact?: boolean
}

/** One notification: who / what / when, unread dot, and its quick actions. */
export function NotificationItem({
  notification,
  onOpen,
  onMarkRead,
  onDelete,
  compact,
}: NotificationItemProps) {
  const Icon = ICONS[notification.kind] ?? Bell
  const unread = notification.read_at === null
  const link = notificationLink(notification.target)

  const body = (
    <>
      <div className="relative shrink-0">
        {notification.actor ? (
          <Avatar name={notification.actor.name} src={notification.actor.avatar_url} size="sm" />
        ) : (
          <span className="inline-flex size-8 items-center justify-center rounded-full bg-primary-soft text-primary">
            <Icon className="size-4" aria-hidden />
          </span>
        )}
        {notification.actor && (
          <span className="absolute -end-1 -bottom-1 rounded-full bg-surface p-0.5 text-primary shadow-card">
            <Icon className="size-3" aria-hidden />
          </span>
        )}
      </div>
      <div className="min-w-0 flex-1">
        <p className={cn('text-sm', unread ? 'font-semibold' : 'font-medium')}>
          {notification.title}
        </p>
        {notification.message && (
          <p className={cn('text-xs text-muted', compact && 'line-clamp-2')}>
            {notification.message}
          </p>
        )}
        {notification.created_at && (
          <p className="mt-0.5 text-[11px] text-subtle">
            {formatRelative(notification.created_at)}
          </p>
        )}
      </div>
      {unread && (
        <span className="mt-1.5 size-2 shrink-0 rounded-full bg-primary" aria-label="Unread" />
      )}
    </>
  )

  return (
    <div className={cn('group flex items-start gap-1 rounded-lg', unread && 'bg-primary-soft/40')}>
      {link ? (
        <Link
          to={link}
          onClick={() => onOpen(notification)}
          className="flex min-w-0 flex-1 items-start gap-3 rounded-lg p-2.5 hover:bg-surface-muted"
        >
          {body}
        </Link>
      ) : (
        <button
          type="button"
          onClick={() => onOpen(notification)}
          className="flex min-w-0 flex-1 items-start gap-3 rounded-lg p-2.5 text-start hover:bg-surface-muted"
        >
          {body}
        </button>
      )}
      {(onMarkRead || onDelete) && (
        <div className="flex shrink-0 flex-col gap-1 p-1.5">
          {onMarkRead && unread && (
            <Button
              variant="ghost"
              size="icon"
              className="size-7 text-muted"
              aria-label="Mark as read"
              onClick={() => onMarkRead(notification)}
            >
              <Check />
            </Button>
          )}
          {onDelete && (
            <Button
              variant="ghost"
              size="icon"
              className="size-7 text-muted hover:text-danger"
              aria-label="Delete notification"
              onClick={() => onDelete(notification)}
            >
              <Trash2 />
            </Button>
          )}
        </div>
      )}
    </div>
  )
}
