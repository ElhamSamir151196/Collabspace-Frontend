import { CalendarDays } from 'lucide-react'
import { EmptyState } from '@/components/ui'
import { cn } from '@/lib/utils'
import { Link } from 'react-router'
import type { Meeting } from '../types'
import { endMinutes, layoutDay, meetingTimeRange, toIsoDate, toMinutes } from '../week'
import { MeetingCard, MeetingStateBadge } from './MeetingCard'

/** Height of one hour row (px). */
const HOUR_HEIGHT = 80
/** Cards are at least this tall (in minutes), so title, time, people and Join fit. */
const MIN_CARD_MINUTES = 60
/** Always show at least 08:00 – 18:00; earlier / later meetings widen the range. */
const DAY_START = 8
const DAY_END = 18

const weekday = new Intl.DateTimeFormat('en', { weekday: 'short' })
const longDay = new Intl.DateTimeFormat('en', { weekday: 'long', month: 'short', day: 'numeric' })

export interface WeekCalendarProps {
  days: Date[]
  meetings: Meeting[]
  /** "2026-12-18" — highlighted column. */
  today: string
}

function groupByDay(meetings: Meeting[]): Map<string, Meeting[]> {
  const byDay = new Map<string, Meeting[]>()
  for (const meeting of meetings) {
    const list = byDay.get(meeting.date) ?? []
    list.push(meeting)
    byDay.set(meeting.date, list)
  }
  return byDay
}

/** Desktop: time grid (Figma "Meetings Schedule"). Phones: a list per day. */
export function WeekCalendar({ days, meetings, today }: WeekCalendarProps) {
  const byDay = groupByDay(meetings)
  return (
    <>
      <div className="hidden md:block">
        <TimeGrid days={days} byDay={byDay} today={today} />
      </div>
      <div className="md:hidden">
        <DayList days={days} byDay={byDay} today={today} />
      </div>
    </>
  )
}

interface DaysProps {
  days: Date[]
  byDay: Map<string, Meeting[]>
  today: string
}

function TimeGrid({ days, byDay, today }: DaysProps) {
  const all = [...byDay.values()].flat()
  const first = Math.min(DAY_START, ...all.map((m) => Math.floor(toMinutes(m.start_time) / 60)))
  const last = Math.min(
    24,
    Math.max(
      DAY_END,
      ...all.map((m) =>
        Math.ceil(Math.max(endMinutes(m), toMinutes(m.start_time) + MIN_CARD_MINUTES) / 60),
      ),
    ),
  )
  const hours = Array.from({ length: last - first }, (_, index) => first + index)

  return (
    <div className="overflow-x-auto rounded-card border border-border bg-surface">
      <div className="grid min-w-[880px] grid-cols-[64px_repeat(7,minmax(0,1fr))]">
        {/* Header row */}
        <div className="border-b border-border px-2 py-2 text-center text-xs font-medium text-muted">
          Time
        </div>
        {days.map((day) => {
          const iso = toIsoDate(day)
          const isToday = iso === today
          return (
            <div
              key={iso}
              className={cn(
                'border-s border-b border-border px-2 py-2 text-center text-xs',
                isToday && 'bg-primary-soft',
              )}
            >
              <span className={cn('block font-medium', isToday && 'text-primary')}>
                {isToday ? 'Today' : weekday.format(day)}
              </span>
              <span className="text-muted">{day.getDate()}</span>
            </div>
          )
        })}

        {/* Hours column */}
        <div>
          {hours.map((hour) => (
            <div
              key={hour}
              style={{ height: HOUR_HEIGHT }}
              className="border-b border-border pt-1 text-center text-xs text-muted last:border-b-0"
            >
              {String(hour).padStart(2, '0')}:00
            </div>
          ))}
        </div>

        {/* One column per day; meetings are positioned by their minutes. */}
        {days.map((day) => {
          const iso = toIsoDate(day)
          const placed = layoutDay(byDay.get(iso) ?? [], MIN_CARD_MINUTES)
          return (
            <div
              key={iso}
              className={cn(
                'relative border-s border-border',
                iso === today && 'bg-primary-soft/60',
              )}
              style={{ height: hours.length * HOUR_HEIGHT }}
            >
              {hours.map((hour) => (
                <div
                  key={hour}
                  aria-hidden
                  style={{ top: (hour - first) * HOUR_HEIGHT, height: HOUR_HEIGHT }}
                  className="absolute inset-x-0 border-b border-border"
                />
              ))}
              {placed.map(({ meeting, lane, lanes }) => {
                const top = ((toMinutes(meeting.start_time) - first * 60) / 60) * HOUR_HEIGHT
                const minutes = Math.max(
                  endMinutes(meeting) - toMinutes(meeting.start_time),
                  MIN_CARD_MINUTES,
                )
                const height = (minutes / 60) * HOUR_HEIGHT - 4
                return (
                  <MeetingCard
                    key={meeting.id}
                    meeting={meeting}
                    compact={height < 64}
                    className="absolute"
                    style={{
                      // A late meeting drawn taller than it is stays inside the day.
                      top: Math.min(top, hours.length * HOUR_HEIGHT - height - 4) + 2,
                      height,
                      insetInlineStart: `calc(${(lane / lanes) * 100}% + 3px)`,
                      width: `calc(${100 / lanes}% - 6px)`,
                    }}
                  />
                )
              })}
            </div>
          )
        })}
      </div>
    </div>
  )
}

function DayList({ days, byDay, today }: DaysProps) {
  const withMeetings = days.filter((day) => (byDay.get(toIsoDate(day))?.length ?? 0) > 0)

  if (withMeetings.length === 0) {
    return (
      <EmptyState
        icon={<CalendarDays />}
        title="No meetings this week"
        description="Meetings you're invited to will show up here."
      />
    )
  }

  return (
    <div className="space-y-4">
      {withMeetings.map((day) => {
        const iso = toIsoDate(day)
        const list = [...(byDay.get(iso) ?? [])].sort((a, b) =>
          a.start_time.localeCompare(b.start_time),
        )
        return (
          <section key={iso} aria-label={longDay.format(day)}>
            <h2 className={cn('mb-2 text-sm font-semibold', iso === today && 'text-primary')}>
              {iso === today ? `Today · ${longDay.format(day)}` : longDay.format(day)}
            </h2>
            <ul className="space-y-2">
              {list.map((meeting) => (
                <li key={meeting.id}>
                  <Link
                    to={`/meetings/${meeting.id}`}
                    className="flex items-center justify-between gap-3 rounded-card border border-border bg-surface p-3 hover:border-primary"
                  >
                    <span className="min-w-0">
                      <span
                        className={cn(
                          'block truncate text-sm font-medium',
                          meeting.state === 'cancelled' && 'line-through',
                        )}
                      >
                        {meeting.title}
                      </span>
                      <span className="text-xs text-muted">
                        {meetingTimeRange(meeting)}
                        {meeting.project && ` · ${meeting.project.name}`}
                      </span>
                    </span>
                    <MeetingStateBadge meeting={meeting} />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )
      })}
    </div>
  )
}
