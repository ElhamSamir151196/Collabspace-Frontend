import { Bell, CheckCheck } from 'lucide-react'
import { PageHeader } from '@/app/layout/PageHeader'
import { Button, Card, EmptyState, ErrorState, Pagination, Select, Skeleton } from '@/components/ui'
import { useUrlParams } from '@/lib/url-state'
import { cn } from '@/lib/utils'
import { NotificationItem } from '../components/NotificationItem'
import {
  useDeleteNotification,
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useNotifications,
  useUnreadNotifications,
} from '../hooks'
import type { NotificationKind } from '../types'

const KIND_OPTIONS: { value: NotificationKind; label: string }[] = [
  { value: 'task_assigned', label: 'New task' },
  { value: 'task_status_changed', label: 'Task updated' },
  { value: 'task_due_soon', label: 'Task due soon' },
  { value: 'mentioned', label: 'Mentions' },
  { value: 'meeting_invited', label: 'Meeting invitations' },
  { value: 'meeting_rescheduled', label: 'Meetings rescheduled' },
  { value: 'meeting_cancelled', label: 'Meetings cancelled' },
  { value: 'meeting_reminder', label: 'Meeting reminders' },
  { value: 'added_to_project', label: 'Added to a project' },
  { value: 'added_to_team', label: 'Added to a team' },
]

/** /notifications — all or unread, by kind, page by page; read / delete each one. */
export function NotificationsPage() {
  const { params, set } = useUrlParams()
  const onlyUnread = params.get('filter') === 'unread'
  const kind = (params.get('kind') as NotificationKind | null) ?? undefined
  const page = Math.max(1, Number(params.get('page')) || 1)

  const list = useNotifications({ unread: onlyUnread || undefined, kind, page, per_page: 20 })
  const unread = useUnreadNotifications()
  const markRead = useMarkNotificationRead()
  const markAll = useMarkAllNotificationsRead()
  const remove = useDeleteNotification()

  return (
    <>
      <PageHeader
        title="Notifications"
        actions={
          (unread.data ?? 0) > 0 && (
            <Button
              variant="secondary"
              onClick={() => markAll.mutate()}
              loading={markAll.isPending}
            >
              <CheckCheck /> Mark all as read
            </Button>
          )
        }
      />

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div
          role="tablist"
          aria-label="Show"
          className="inline-flex rounded-lg bg-surface-muted p-1 text-sm"
        >
          {(
            [
              [false, 'All'],
              [true, `Unread${unread.data ? ` (${unread.data})` : ''}`],
            ] as const
          ).map(([value, label]) => (
            <button
              key={label}
              type="button"
              role="tab"
              aria-selected={onlyUnread === value}
              onClick={() => set('filter', value ? 'unread' : undefined)}
              className={cn(
                'rounded-md px-3 py-1.5 font-medium',
                onlyUnread === value
                  ? 'bg-surface shadow-card'
                  : 'text-muted hover:text-foreground',
              )}
            >
              {label}
            </button>
          ))}
        </div>
        <Select
          variant="pill"
          aria-label="Kind"
          placeholder="All kinds"
          options={KIND_OPTIONS}
          value={kind ?? ''}
          onChange={(event) => set('kind', event.target.value || undefined)}
        />
      </div>

      <Card className="p-2">
        {list.error && !list.data ? (
          <ErrorState error={list.error} onRetry={() => void list.refetch()} />
        ) : !list.data ? (
          <div className="space-y-2 p-2">
            {Array.from({ length: 6 }, (_, index) => (
              <Skeleton key={index} className="h-16 w-full" />
            ))}
          </div>
        ) : list.data.items.length === 0 ? (
          <EmptyState
            icon={<Bell />}
            title={onlyUnread ? 'No unread notifications' : 'No notifications'}
            description={
              onlyUnread || kind ? 'Try "All" or another kind.' : 'New activity will show up here.'
            }
          />
        ) : (
          <ul className="flex flex-col gap-1" aria-busy={list.isFetching}>
            {list.data.items.map((notification) => (
              <li key={notification.id}>
                <NotificationItem
                  notification={notification}
                  onOpen={(item) => !item.read_at && markRead.mutate(item)}
                  onMarkRead={(item) => markRead.mutate(item)}
                  onDelete={(item) => remove.mutate(item)}
                />
              </li>
            ))}
          </ul>
        )}
      </Card>
      {list.data && (
        <Pagination
          meta={list.data.pagination}
          itemLabel="notifications"
          onPageChange={(next) => set('page', next > 1 ? String(next) : undefined)}
        />
      )}
    </>
  )
}
