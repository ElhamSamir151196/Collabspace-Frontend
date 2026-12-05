import { ChevronLeft, ChevronRight, Plus } from 'lucide-react'
import { useState } from 'react'
import { PageHeader } from '@/app/layout/PageHeader'
import { Button, Card, ErrorState, Select, Skeleton } from '@/components/ui'
import { usePermission } from '@/features/auth/hooks'
import { useUrlParams } from '@/lib/url-state'
import { MeetingFormModal } from '../components/MeetingFormModal'
import { WeekCalendar } from '../components/WeekCalendar'
import { useMeetings } from '../hooks'
import { useNow } from '../join'
import { addDays, startOfWeek, toIsoDate, weekDays, weekFromParam } from '../week'

const monthYear = new Intl.DateTimeFormat('en', { month: 'long', year: 'numeric' })
const monthOnly = new Intl.DateTimeFormat('en', { month: 'long' })

/** "December 2026", or "December 2026 – January 2027" for a week across two months. */
function weekTitle(days: Date[]): string {
  const first = days[0]!
  const last = days[days.length - 1]!
  if (first.getMonth() === last.getMonth()) return monthYear.format(first)
  return first.getFullYear() === last.getFullYear()
    ? `${monthOnly.format(first)} – ${monthYear.format(last)}`
    : `${monthYear.format(first)} – ${monthYear.format(last)}`
}

/**
 * /meetings?week=2026-12-14&mine=1 — the week's meetings (Figma "Meetings Schedule").
 * "Add Meeting +" for managers (`meetings.manage`; the project is checked by the API).
 */
export function MeetingsPage() {
  const { params, set } = useUrlParams()
  // "Today" from state (updated every minute), so a page left open moves on to a new day.
  const today = new Date(useNow(60_000))
  const thisMonday = toIsoDate(startOfWeek(today))
  const monday = weekFromParam(params.get('week'), today)
  const days = weekDays(monday)
  const mine = params.get('mine') === '1'
  const isThisWeek = toIsoDate(monday) === thisMonday

  const canCreate = usePermission('meetings.manage')
  const [creating, setCreating] = useState(false)

  const meetings = useMeetings({
    from: toIsoDate(days[0]!),
    to: toIsoDate(days[6]!),
    mine: mine || undefined,
    limit: 500,
  })

  const goToWeek = (date: Date) => {
    const iso = toIsoDate(startOfWeek(date))
    set('week', iso === thisMonday ? undefined : iso)
  }

  return (
    <>
      <PageHeader
        title="Meetings"
        actions={
          canCreate && (
            <Button pill onClick={() => setCreating(true)}>
              Add Meeting <Plus />
            </Button>
          )
        }
      />

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon"
            aria-label="Previous week"
            onClick={() => goToWeek(addDays(monday, -7))}
          >
            <ChevronLeft />
          </Button>
          <h2 className="min-w-40 text-center text-sm font-semibold" aria-live="polite">
            {weekTitle(days)}
          </h2>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Next week"
            onClick={() => goToWeek(addDays(monday, 7))}
          >
            <ChevronRight />
          </Button>
        </div>

        <div className="flex items-center gap-2">
          {!isThisWeek && (
            <Button variant="secondary" size="sm" pill onClick={() => goToWeek(today)}>
              This Week
            </Button>
          )}
          <Select
            variant="pill"
            aria-label="Show"
            options={[
              { value: '', label: 'All meetings' },
              { value: '1', label: 'My meetings' },
            ]}
            value={mine ? '1' : ''}
            onChange={(event) => set('mine', event.target.value || undefined)}
          />
        </div>
      </div>

      {meetings.error && !meetings.data ? (
        <Card>
          <ErrorState error={meetings.error} onRetry={() => void meetings.refetch()} />
        </Card>
      ) : !meetings.data ? (
        <Skeleton className="h-[560px] w-full rounded-card" />
      ) : (
        <div aria-busy={meetings.isFetching}>
          <WeekCalendar days={days} meetings={meetings.data} today={toIsoDate(today)} />
          {meetings.data.length === 0 && (
            <p className="mt-3 hidden text-center text-sm text-muted md:block">
              No meetings this week.
            </p>
          )}
        </div>
      )}

      {canCreate && (
        <MeetingFormModal
          open={creating}
          onOpenChange={setCreating}
          // In another week, start on its Monday instead of today.
          defaultDate={isThisWeek ? undefined : toIsoDate(monday)}
        />
      )}
    </>
  )
}
