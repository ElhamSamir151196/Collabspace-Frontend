import type { NotificationTarget } from './types'

/**
 * Where a notification opens. Tasks open their project board with the task details
 * (`?task=`); teams have no page of their own, so they open nothing.
 */
export function notificationLink(target: NotificationTarget | null): string | null {
  if (!target) return null
  switch (target.type) {
    case 'project':
      return `/projects/${target.project_slug}`
    case 'task':
      return `/projects/${target.project_slug}/tasks?task=${target.id}`
    case 'meeting':
      return `/meetings/${target.id}`
    case 'message':
      return `/chats/${target.conversation_id}`
    default:
      return null
  }
}
