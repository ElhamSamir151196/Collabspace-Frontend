import { Plus, Video } from 'lucide-react'
import { Button } from '@/components/ui'
import type { ButtonProps } from '@/components/ui'
import { joinBlocker, useJoinAction, useNow } from '../join'
import type { Meeting } from '../types'

export interface JoinButtonProps {
  meeting: Meeting
  /** "card": small "Join +" on calendar cards, shown only while joinable. */
  variant?: 'card' | 'page'
  size?: ButtonProps['size']
}

/** "Join" for participants and managers (`can.join`); the reason is shown when it's off. */
export function JoinButton({ meeting, variant = 'page', size = 'md' }: JoinButtonProps) {
  const now = useNow()
  const { onJoin, pending } = useJoinAction(meeting)
  const blocker = joinBlocker(meeting, now)

  if (!meeting.can?.join) return null

  if (variant === 'card') {
    if (blocker) return null
    return (
      <button
        type="button"
        onClick={onJoin}
        disabled={pending}
        aria-label={`Join ${meeting.title}`}
        className="inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[11px] font-medium text-foreground hover:bg-primary-soft hover:text-primary disabled:opacity-60"
      >
        Join <Plus className="size-3" aria-hidden />
      </button>
    )
  }

  return (
    <span className="flex items-center gap-2">
      {blocker && <span className="hidden text-xs text-muted sm:inline">{blocker}</span>}
      <Button size={size} onClick={onJoin} loading={pending} disabled={blocker !== null}>
        <Video /> Join meeting
      </Button>
    </span>
  )
}
