import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { QueryClient, QueryKey } from '@tanstack/react-query'
import type { Paginated } from '@/types/api'
import { notificationsApi } from './api'
import type { AppNotification, NotificationListParams } from './types'

export const notificationKeys = {
  all: ['notifications'] as const,
  lists: () => [...notificationKeys.all, 'list'] as const,
  list: (params: NotificationListParams) => [...notificationKeys.lists(), params] as const,
  unread: () => [...notificationKeys.all, 'unread'] as const,
}

export function useNotifications(params: NotificationListParams, enabled = true) {
  return useQuery({
    queryKey: notificationKeys.list(params),
    queryFn: () => notificationsApi.list(params),
    placeholderData: keepPreviousData,
    enabled,
  })
}

export function useUnreadNotifications(enabled = true) {
  return useQuery({
    queryKey: notificationKeys.unread(),
    queryFn: notificationsApi.unreadCount,
    select: (data) => data.unread_count,
    enabled,
    // The WebSocket keeps it current; this is the safety net if it disconnects.
    refetchInterval: 5 * 60_000,
  })
}

// ---------------------------------------------------------------------------
// Cache helpers (shared by mutations and the live WebSocket event)
// ---------------------------------------------------------------------------

type ListPage = Paginated<AppNotification>

function changeUnread(client: QueryClient, delta: number) {
  client.setQueryData<{ unread_count: number }>(notificationKeys.unread(), (data) =>
    data ? { unread_count: Math.max(0, data.unread_count + delta) } : data,
  )
}

/** A notification pushed live: on top of every cached list it belongs to, badge +1. */
export function addLiveNotification(client: QueryClient, notification: AppNotification) {
  for (const [key, page] of client.getQueriesData<ListPage>({
    queryKey: notificationKeys.lists(),
  })) {
    if (!page) continue
    const params = (key[2] ?? {}) as NotificationListParams
    const fits = (!params.kind || params.kind === notification.kind) && (params.page ?? 1) === 1
    if (!fits || page.items.some((item) => item.id === notification.id)) continue
    client.setQueryData<ListPage>(key, {
      ...page,
      items: [notification, ...page.items].slice(0, params.per_page ?? 20),
    })
  }
  changeUnread(client, +1)
}

function snapshot(client: QueryClient): [QueryKey, unknown][] {
  return client.getQueriesData({ queryKey: notificationKeys.all })
}

function restore(client: QueryClient, saved: [QueryKey, unknown][] | undefined) {
  for (const [key, data] of saved ?? []) client.setQueryData(key, data)
}

/** Applies `change` to every cached list; null drops the item. Read items leave "unread" lists. */
function updateItems(
  client: QueryClient,
  change: (item: AppNotification) => AppNotification | null,
) {
  for (const [key, page] of client.getQueriesData<ListPage>({
    queryKey: notificationKeys.lists(),
  })) {
    if (!page) continue
    const onlyUnread = Boolean(((key[2] ?? {}) as NotificationListParams).unread)
    const items = page.items.flatMap((item) => {
      const next = change(item)
      return next && !(onlyUnread && next.read_at) ? [next] : []
    })
    client.setQueryData<ListPage>(key, { ...page, items })
  }
}

// ---------------------------------------------------------------------------
// Mutations (optimistic: the list and badge change at once, roll back on error)
// ---------------------------------------------------------------------------

export function useMarkNotificationRead() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (notification: AppNotification) => notificationsApi.markRead(notification.id),
    onMutate: async (notification) => {
      if (notification.read_at) return { saved: undefined }
      await client.cancelQueries({ queryKey: notificationKeys.all })
      const saved = snapshot(client)
      const now = new Date().toISOString()
      updateItems(client, (item) =>
        item.id === notification.id ? { ...item, read_at: now } : item,
      )
      changeUnread(client, -1)
      return { saved }
    },
    onError: (_error, _notification, context) => restore(client, context?.saved),
  })
}

export function useMarkAllNotificationsRead() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: notificationsApi.markAllRead,
    onMutate: async () => {
      await client.cancelQueries({ queryKey: notificationKeys.all })
      const saved = snapshot(client)
      const now = new Date().toISOString()
      updateItems(client, (item) => (item.read_at ? item : { ...item, read_at: now }))
      client.setQueryData(notificationKeys.unread(), { unread_count: 0 })
      return { saved }
    },
    onError: (_error, _variables, context) => restore(client, context?.saved),
    // "Unread" lists are now empty: load them again.
    onSettled: () => void client.invalidateQueries({ queryKey: notificationKeys.lists() }),
  })
}

export function useDeleteNotification() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (notification: AppNotification) => notificationsApi.delete(notification.id),
    onMutate: async (notification) => {
      await client.cancelQueries({ queryKey: notificationKeys.all })
      const saved = snapshot(client)
      updateItems(client, (item) => (item.id === notification.id ? null : item))
      if (!notification.read_at) changeUnread(client, -1)
      return { saved }
    },
    onError: (_error, _notification, context) => restore(client, context?.saved),
    onSettled: () => void client.invalidateQueries({ queryKey: notificationKeys.lists() }),
  })
}
