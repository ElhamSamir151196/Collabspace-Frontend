/**
 * Display formatting for dates, times and numbers (English, the user's local time zone).
 * Date-only values from the API ("2026-12-18") are read as local dates, not UTC midnight,
 * so they never shift by a day.
 */

const dayMonth = new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric' })
const dayMonthYear = new Intl.DateTimeFormat('en', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
})
const shortTime = new Intl.DateTimeFormat('en', {
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
})
const shortMonth = new Intl.DateTimeFormat('en', { month: 'short' })
const longMonth = new Intl.DateTimeFormat('en', { month: 'long', year: 'numeric' })

/** "2026-12-18" → local Date; full ISO strings are parsed as they are. */
export function toDate(value: string): Date {
  const dateOnly = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  if (dateOnly) {
    const [, y, m, d] = dateOnly
    return new Date(Number(y), Number(m) - 1, Number(d))
  }
  return new Date(value)
}

function startOfDay(date: Date): number {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime()
}

/** Whole days from today: 0 today, 1 tomorrow, -1 yesterday. */
export function daysFromToday(value: string): number {
  return Math.round((startOfDay(toDate(value)) - startOfDay(new Date())) / 86_400_000)
}

/** "Dec 12" (adds the year when it isn't this year). */
export function formatDate(value: string): string {
  const date = toDate(value)
  return date.getFullYear() === new Date().getFullYear()
    ? dayMonth.format(date)
    : dayMonthYear.format(date)
}

/** "Today" / "Tomorrow" / "Dec 12". */
export function formatDay(value: string): string {
  const days = daysFromToday(value)
  if (days === 0) return 'Today'
  if (days === 1) return 'Tomorrow'
  return formatDate(value)
}

/** "13:00" */
export function formatTime(value: string): string {
  return shortTime.format(toDate(value))
}

/** "2026-03" → "Mar" */
export function formatMonthShort(month: string): string {
  return shortMonth.format(toDate(`${month}-01`))
}

/** "2026-03" → "March 2026" */
export function formatMonthLong(month: string): string {
  return longMonth.format(toDate(`${month}-01`))
}

/** Due date wording on task cards: "due today", "due tomorrow", "2 days overdue", "due Dec 18". */
export function formatDue(value: string): string {
  const days = daysFromToday(value)
  if (days === 0) return 'due today'
  if (days === 1) return 'due tomorrow'
  if (days < 0) return `${-days} day${days === -1 ? '' : 's'} overdue`
  return `due ${formatDate(value)}`
}

/** +9 → "+9%", -4 → "-4%", 0 → "0%" */
export function formatSignedPercent(value: number, unit = '%'): string {
  return `${value > 0 ? '+' : ''}${value}${unit}`
}

const relative = new Intl.RelativeTimeFormat('en', { numeric: 'auto' })

/** "just now", "5 min ago", "3h ago", "yesterday", then a date. */
export function formatRelative(value: string): string {
  const seconds = Math.round((toDate(value).getTime() - Date.now()) / 1000)
  const abs = Math.abs(seconds)
  if (abs < 45) return 'just now'
  if (abs < 3600) return relative.format(Math.round(seconds / 60), 'minute')
  if (abs < 86_400) return relative.format(Math.round(seconds / 3600), 'hour')
  if (abs < 7 * 86_400) return relative.format(Math.round(seconds / 86_400), 'day')
  return formatDate(value)
}
