import type { CSSProperties } from 'react'
import { Link } from 'react-router'
import { AvatarGroup, Badge } from '@/components/ui'
import { cn } from '@/lib/utils'
import type { Meeting } from '../types'
import { meetingTimeRange } from '../week'
import { JoinButton } from './JoinButton'

export function MeetingStateBadge({ meeting }: { meeting: Meeting }) {
  if (meeting.state === 'live') {
    return (
      <Badge tone="danger" dot>
        Live
      </Badge>
    )
  }
  if (meeting.state === 'cancelled') return <Badge tone="neutral">Cancelled</Badge>
  if (meeting.state === 'ended') return <Badge tone="neutral">Ended</Badge>
  return null
}

export interface MeetingCardProps {
  meeting: Meeting
  /** Short meetings in the calendar grid: title and time only. */
  compact?: boolean
  className?: string
  style?: CSSProperties
}

/**
 * A meeting in the calendar: title, time, people and "Join +".
 * The title link stretches over the whole card; Join sits above it (no button inside a link).
 */
export function MeetingCard({ meeting, compact = false, className, style }: MeetingCardProps) {
  const cancelled = meeting.state === 'cancelled'
  const people = meeting.participants ?? []

  return (
    <div
      style={style}
      className={cn(
        'relative flex flex-col overflow-hidden rounded-lg border border-border bg-surface px-2 py-1.5 shadow-card transition-colors focus-within:border-primary hover:border-primary',
        meeting.state === 'live' && 'border-danger/40',
        cancelled && 'bg-surface-muted opacity-70',
        className,
      )}
    >
      <span className="flex items-center gap-1">
        <Link
          to={`/meetings/${meeting.id}`}
          className={cn(
            'truncate text-xs font-medium outline-none after:absolute after:inset-0 after:content-[""]',
            cancelled && 'line-through',
          )}
        >
          {meeting.title}
        </Link>
        {meeting.state === 'live' && (
          <span
            className="size-1.5 shrink-0 rounded-full bg-danger"
            role="img"
            aria-label="Live now"
          />
        )}
      </span>
      <span className="truncate text-[11px] text-muted">
        {meetingTimeRange(meeting)}
        {cancelled && ' · Cancelled'}
      </span>
      {!compact && (people.length > 0 || meeting.can?.join) && (
        <span className="mt-auto flex items-center justify-between gap-1 pt-1">
          <AvatarGroup people={people} max={2} />
          <span className="relative z-10">
            <JoinButton meeting={meeting} variant="card" />
          </span>
        </span>
      )}
    </div>
  )
}
