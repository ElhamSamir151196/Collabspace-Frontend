import { Play, Video } from 'lucide-react'
import type { Meeting } from '../types'
import { joinBlocker, useJoinAction, useNow } from '../join'

/**
 * The big picture of the meeting page (Figma "Live Meeting"). When I may join now,
 * the whole picture is the "Join" button; otherwise it says why not.
 */
export function MeetingCover({ meeting }: { meeting: Meeting }) {
  const now = useNow()
  const { onJoin, pending } = useJoinAction(meeting)
  const blocker = meeting.can?.join
    ? joinBlocker(meeting, now)
    : 'You are not invited to this meeting.'
  const joinable = blocker === null

  const picture = meeting.cover_url ? (
    <img
      src={meeting.cover_url}
      alt=""
      className="size-full object-cover"
      // Covers are public files; a broken link just shows the background.
      onError={(event) => (event.currentTarget.style.display = 'none')}
    />
  ) : (
    <span className="flex size-full items-center justify-center bg-linear-to-br from-primary-soft to-surface-muted">
      <Video className="size-12 text-primary/50" aria-hidden />
    </span>
  )

  const overlay = (
    <span className="absolute inset-0 flex items-center justify-center">
      {joinable ? (
        <span className="flex items-center gap-2 rounded-full bg-black/55 px-4 py-2 text-sm font-medium text-white shadow-lg transition-transform group-hover:scale-105">
          <Play className="size-4 fill-current" aria-hidden />
          {pending ? 'Opening…' : 'Join meeting'}
        </span>
      ) : (
        <span className="rounded-full bg-black/45 px-3 py-1.5 text-xs text-white">{blocker}</span>
      )}
    </span>
  )

  const frame =
    'group relative block aspect-[16/9] w-full sm:aspect-[21/8] overflow-hidden rounded-card bg-surface-muted'

  return joinable ? (
    <button
      type="button"
      onClick={onJoin}
      disabled={pending}
      aria-label={`Join ${meeting.title}`}
      className={frame}
    >
      {picture}
      {overlay}
    </button>
  ) : (
    <div className={frame}>
      {picture}
      {overlay}
    </div>
  )
}
