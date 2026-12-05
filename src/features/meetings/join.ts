import { useEffect, useState } from 'react'
import { notify } from '@/lib/notify'
import { useJoinMeeting } from './hooks'
import type { Meeting } from './types'
import { canJoinNow, EARLY_JOIN_MINUTES } from './week'

/** The current time, updated every `intervalMs` (Join opens / closes on its own, "Today" moves). */
export function useNow(intervalMs = 30_000): number {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), intervalMs)
    return () => window.clearInterval(timer)
  }, [intervalMs])
  return now
}

/** Why Join is off, or null when it can be used now. */
export function joinBlocker(meeting: Meeting, now: number): string | null {
  if (meeting.state === 'cancelled') return 'This meeting was cancelled.'
  if (meeting.state === 'ended' || now > new Date(meeting.end_at).getTime()) {
    return 'This meeting has ended.'
  }
  if (!meeting.meeting_link) return 'This meeting has no link yet.'
  if (!canJoinNow(meeting, now)) {
    return `You can join ${EARLY_JOIN_MINUTES} minutes before it starts.`
  }
  return null
}

/**
 * Marks me as attended (POST /meetings/{id}/join), then opens the meeting link.
 * The tab is opened on the click itself, so pop-up blockers allow it, and gets the
 * link once the API agrees (closed again if it refuses; the API's reason is a toast).
 */
export function useJoinAction(meeting: Meeting) {
  const join = useJoinMeeting()
  const onJoin = () => {
    const tab = window.open('about:blank', '_blank')
    join.mutate(meeting.id, {
      onSuccess: ({ data }) => {
        const link = data.meeting_link ?? meeting.meeting_link
        if (!link) return tab?.close()
        if (tab) {
          tab.opener = null
          tab.location.href = link
        } else {
          // The browser blocked the new tab: a click on the toast is a new user gesture.
          notify.message('You joined the meeting', {
            description: 'Your browser blocked the new tab.',
            action: {
              label: 'Open meeting',
              onClick: () => void window.open(link, '_blank', 'noopener,noreferrer'),
            },
          })
        }
      },
      onError: () => tab?.close(),
    })
  }
  return { onJoin, pending: join.isPending }
}
