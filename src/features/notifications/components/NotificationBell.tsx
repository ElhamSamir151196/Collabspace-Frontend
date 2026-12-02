import { Bell, CheckCheck } from 'lucide-react'
import { Popover } from 'radix-ui'
import { useState } from 'react'
import { Link } from 'react-router'
import { Button, EmptyState, ErrorState, Skeleton } from '@/components/ui'
import {
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useNotifications,
  useUnreadNotifications,
} from '../hooks'
import { NotificationItem } from './NotificationItem'

const PREVIEW_COUNT = 8

/**
 * Top-bar bell: unread count, and a panel with the latest notifications.
 * Opening one marks it read; the list loads when the panel opens.
 */
export function NotificationBell() {
  const [open, setOpen] = useState(false)
  const unread = useUnreadNotifications()
  const list = useNotifications({ per_page: PREVIEW_COUNT }, open)
  const markRead = useMarkNotificationRead()
  const markAll = useMarkAllNotificationsRead()
  const count = unread.data ?? 0

  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="relative"
          aria-label={count > 0 ? `Notifications, ${count} unread` : 'Notifications'}
        >
          <Bell />
          {count > 0 && (
            <span className="absolute -end-0.5 -top-0.5 inline-flex min-w-4 justify-center rounded-full bg-danger px-1 text-[10px] leading-4 font-semibold text-white ring-2 ring-surface">
              {count > 99 ? '99+' : count}
            </span>
          )}
        </Button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          align="end"
          sideOffset={8}
          className="z-50 flex max-h-[min(32rem,80dvh)] w-[min(24rem,calc(100vw-1rem))] flex-col rounded-card border border-border bg-surface shadow-lg focus:outline-none"
        >
          <header className="flex items-center justify-between border-b border-border px-4 py-3">
            <h2 className="font-semibold">Notifications</h2>
            {count > 0 && (
              <Button
                variant="link"
                size="sm"
                className="text-xs"
                onClick={() => markAll.mutate()}
                disabled={markAll.isPending}
              >
                <CheckCheck /> Mark all as read
              </Button>
            )}
          </header>

          <div className="min-h-0 flex-1 overflow-y-auto p-2">
            {list.error && !list.data ? (
              <ErrorState error={list.error} onRetry={() => void list.refetch()} />
            ) : !list.data ? (
              <div className="space-y-2 p-1">
                {Array.from({ length: 4 }, (_, index) => (
                  <Skeleton key={index} className="h-14 w-full" />
                ))}
              </div>
            ) : list.data.items.length === 0 ? (
              <EmptyState
                icon={<Bell />}
                title="You're all caught up"
                description="New activity will show up here."
              />
            ) : (
              <ul className="flex flex-col gap-1">
                {list.data.items.map((notification) => (
                  <li key={notification.id}>
                    <NotificationItem
                      compact
                      notification={notification}
                      onOpen={(item) => {
                        if (!item.read_at) markRead.mutate(item)
                        setOpen(false)
                      }}
                    />
                  </li>
                ))}
              </ul>
            )}
          </div>

          <footer className="border-t border-border p-2 text-center">
            <Link
              to="/notifications"
              onClick={() => setOpen(false)}
              className="block rounded-lg py-1.5 text-sm font-medium text-primary hover:bg-surface-muted"
            >
              View all notifications
            </Link>
          </footer>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  )
}
