import { Card, ErrorState, Skeleton } from '@/components/ui'
import { useUserReport } from '../hooks'
import type { ReportFilters } from '../types'
import { CompletedChart } from './ReportCharts'

/** For people without report permissions: their own numbers (GET /reports/users/{me}). */
export function MyReport({ userId, filters }: { userId: number; filters: ReportFilters }) {
  const report = useUserReport(userId, filters)

  if (report.error && !report.data) {
    return (
      <Card>
        <ErrorState error={report.error} onRetry={() => void report.refetch()} />
      </Card>
    )
  }

  const data = report.data
  const cards = data
    ? [
        {
          title: 'Task Completion Rate',
          value: `${data.tasks.completion_rate} %`,
          note: `${data.tasks.completed} of ${data.tasks.assigned} tasks`,
        },
        {
          title: 'On-time Rate',
          value: `${data.tasks.on_time_rate} %`,
          note: `${data.tasks.overdue} overdue now`,
        },
        {
          title: 'Meeting Attendance',
          value: `${data.meetings.attendance_rate} %`,
          note: `${data.meetings.attended} of ${data.meetings.invited} meetings`,
        },
        {
          title: 'Productivity Score',
          value: data.productivity_score,
          note: '60% completion · 30% on time · 10% meetings',
        },
      ]
    : []

  return (
    <div className="space-y-4" aria-busy={report.isFetching}>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {data
          ? cards.map((card) => (
              <Card key={card.title} className="flex flex-col gap-1">
                <h2 className="text-sm font-medium">{card.title}</h2>
                <p className="text-3xl font-semibold tracking-tight">{card.value}</p>
                <p className="text-xs text-muted">{card.note}</p>
              </Card>
            ))
          : Array.from({ length: 4 }, (_, index) => (
              <Skeleton key={index} className="h-28 rounded-card" />
            ))}
      </div>
      <CompletedChart data={data?.completed_per_month} />
    </div>
  )
}
