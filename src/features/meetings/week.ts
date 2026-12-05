import type { Meeting } from './types'

/**
 * Calendar maths. Weeks start on Monday (like the API's default week).
 * Meetings are placed with their `date` / `start_time` / `end_time`, which are in the
 * API's time zone — the same values the form sends.
 */

/** Join opens this many minutes before the start (JoinMeetingAction::EARLY_JOIN_MINUTES). */
export const EARLY_JOIN_MINUTES = 15

/** Local date → "2026-12-18". */
export function toIsoDate(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

/** "2026-12-18" → local Date (no UTC shift). */
export function fromIsoDate(value: string): Date {
  const [year, month, day] = value.split('-').map(Number)
  return new Date(year ?? 1970, (month ?? 1) - 1, day ?? 1)
}

export function addDays(date: Date, days: number): Date {
  const next = new Date(date)
  next.setDate(next.getDate() + days)
  return next
}

/** The Monday of the date's week. */
export function startOfWeek(date: Date): Date {
  const monday = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7))
  return monday
}

/** `?week=2026-12-14` (any day of the week) → its Monday; anything else → this week. */
export function weekFromParam(value: string | null, today: Date): Date {
  if (value && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const date = fromIsoDate(value)
    if (!Number.isNaN(date.getTime())) return startOfWeek(date)
  }
  return startOfWeek(today)
}

export function weekDays(monday: Date): Date[] {
  return Array.from({ length: 7 }, (_, index) => addDays(monday, index))
}

/** "14:30" → 870 */
export function toMinutes(time: string): number {
  const [hours, minutes] = time.split(':').map(Number)
  return (hours ?? 0) * 60 + (minutes ?? 0)
}

/** "10:00 – 10:30" */
export function meetingTimeRange(meeting: Meeting): string {
  return `${meeting.start_time} – ${meeting.end_time}`
}

/** End of a meeting in minutes of its start day (a meeting past midnight ends at 24:00). */
export function endMinutes(meeting: Meeting): number {
  const start = toMinutes(meeting.start_time)
  return Math.min(start + meeting.duration_minutes, 24 * 60)
}

export interface PlacedMeeting {
  meeting: Meeting
  /** Column inside its group of overlapping meetings, and how many columns the group has. */
  lane: number
  lanes: number
}

/**
 * Side by side when meetings overlap (like most calendars). `minMinutes`: the smallest
 * height a card is drawn with — short meetings close together then also sit side by side
 * instead of covering each other.
 */
export function layoutDay(meetings: Meeting[], minMinutes = 0): PlacedMeeting[] {
  const visualEnd = (meeting: Meeting) =>
    Math.max(endMinutes(meeting), toMinutes(meeting.start_time) + minMinutes)
  const sorted = [...meetings].sort(
    (a, b) => toMinutes(a.start_time) - toMinutes(b.start_time) || visualEnd(b) - visualEnd(a),
  )
  const placed: PlacedMeeting[] = []
  let group: PlacedMeeting[] = []
  let laneEnds: number[] = []
  let groupEnd = -1

  const closeGroup = () => {
    for (const item of group) item.lanes = laneEnds.length
    group = []
    laneEnds = []
  }

  for (const meeting of sorted) {
    const start = toMinutes(meeting.start_time)
    if (start >= groupEnd) closeGroup()
    let lane = laneEnds.findIndex((end) => end <= start)
    if (lane === -1) lane = laneEnds.length
    laneEnds[lane] = visualEnd(meeting)
    groupEnd = Math.max(groupEnd, visualEnd(meeting))
    const item = { meeting, lane, lanes: 1 }
    group.push(item)
    placed.push(item)
  }
  closeGroup()
  return placed
}

/** Same rules as the API: not cancelled, has a link, from 15 min before the start to the end. */
export function canJoinNow(meeting: Meeting, now = Date.now()): boolean {
  if (meeting.state === 'cancelled' || !meeting.meeting_link) return false
  const opens = new Date(meeting.start_at).getTime() - EARLY_JOIN_MINUTES * 60_000
  return now >= opens && now <= new Date(meeting.end_at).getTime()
}
