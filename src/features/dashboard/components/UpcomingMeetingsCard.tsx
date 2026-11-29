import { CalendarDays } from 'lucide-react'
import { Link } from 'react-router'
import { AvatarGroup, Badge, Card, CardHeader, EmptyState } from '@/components/ui'
import { formatDay } from '@/lib/format'
import type { Meeting } from '@/types/models'
import { ViewAllLink } from './ViewAllLink'

/** "Up coming meetings": meetings I'm invited to that have not ended (next 3). */
export function UpcomingMeetingsCard({ meetings }: { meetings: Meeting[] }) {
  return (
    <Card>
      <CardHeader
        title="Upcoming meetings"
        action={<ViewAllLink to="/meetings" label="meetings" />}
      />
      {meetings.length === 0 ? (
        <EmptyState
          icon={<CalendarDays />}
          title="No upcoming meetings"
          description="Meetings you're invited to will show up here."
        />
      ) : (
        <ul className="flex flex-col divide-y divide-border">
          {meetings.map((meeting) => (
            <li key={meeting.id} className="py-3 first:pt-0 last:pb-0">
              <Link to={`/meetings/${meeting.id}`} className="group block">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <span className="truncate text-sm font-medium group-hover:text-primary">
                    {meeting.title}
                  </span>
                  <span className="flex shrink-0 items-center gap-1 text-[11px] text-muted">
                    {meeting.state === 'live' ? (
                      <Badge tone="danger" dot>
                        Live
                      </Badge>
                    ) : (
                      formatDay(meeting.date)
                    )}
                    <CalendarDays className="size-3.5" aria-hidden />
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  {meeting.participants && meeting.participants.length > 0 ? (
                    <AvatarGroup people={meeting.participants} max={3} />
                  ) : (
                    <span className="text-[11px] text-muted">
                      {meeting.participants_count ?? 0} participants
                    </span>
                  )}
                  <span className="text-[11px] text-muted">
                    {meeting.start_time} - {meeting.end_time}
                  </span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}
