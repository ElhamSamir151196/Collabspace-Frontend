import type { ReportFilters } from './types'

export type PeriodKey = '3m' | '6m' | '12m' | 'year'

export const PERIOD_OPTIONS: { value: PeriodKey; label: string }[] = [
  { value: '3m', label: 'Last 3 months' },
  { value: '6m', label: 'Last 6 months' },
  { value: '12m', label: 'Last 12 months' },
  { value: 'year', label: 'This year' },
]

/** Same as the API's default (6 months up to today). */
export const DEFAULT_PERIOD: PeriodKey = '6m'

export function isPeriodKey(value: string | null): value is PeriodKey {
  return PERIOD_OPTIONS.some((option) => option.value === value)
}

function isoDate(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

/** "Last N months" = from the 1st of the month N−1 months ago, to today (whole months on charts). */
export function periodRange(
  period: PeriodKey,
  today: Date,
): Required<Pick<ReportFilters, 'from' | 'to'>> {
  const to = isoDate(today)
  if (period === 'year') return { from: `${today.getFullYear()}-01-01`, to }
  const months = period === '3m' ? 3 : period === '6m' ? 6 : 12
  return { from: isoDate(new Date(today.getFullYear(), today.getMonth() - (months - 1), 1)), to }
}
