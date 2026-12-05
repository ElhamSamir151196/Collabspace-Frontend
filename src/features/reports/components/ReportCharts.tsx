import { BarChart3 } from 'lucide-react'
import type { ReactElement, ReactNode } from 'react'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import type { TooltipContentProps } from 'recharts'
import type { NameType, ValueType } from 'recharts/types/component/DefaultTooltipContent'
import { Card, CardHeader, EmptyState, Skeleton } from '@/components/ui'
import { formatMonthLong, formatMonthShort } from '@/lib/format'
import type { ReportOverview } from '../types'

/** One value shown in the tooltip, the legend and the table. */
interface Series<T> {
  label: string
  color: string
  value: (point: T) => string | number
}

const AXIS_TICK = { fontSize: 11, fill: 'var(--color-muted)' }
const ACTIVE_DOT = { r: 4, strokeWidth: 2, stroke: 'var(--color-surface)' }

// ---------------------------------------------------------------------------
// "Task Completion Time vs Deadline": % of tasks finished by their due date.
// ---------------------------------------------------------------------------

type OnTime = ReportOverview['task_time_vs_deadline'][number]

const ON_TIME_SERIES: Series<OnTime>[] = [
  { label: 'On time', color: 'var(--color-chart-1)', value: (p) => `${p.on_time_rate} %` },
  { label: 'Completed', color: 'var(--color-subtle)', value: (p) => p.completed },
  { label: 'Finished on time', color: 'var(--color-success)', value: (p) => p.on_time },
  { label: 'Late', color: 'var(--color-danger)', value: (p) => p.late },
]
const OnTimeTooltip = tooltipFor(ON_TIME_SERIES)

export function OnTimeChart({ data }: { data: OnTime[] | undefined }) {
  return (
    <ChartCard
      title="Task Completion Time vs Deadline"
      description="Share of completed tasks finished by their due date, per month."
      loading={!data}
      empty={data?.every((point) => point.completed === 0)}
      emptyText="No tasks were completed in this period."
      table={
        data && (
          <ChartTable
            caption="Tasks completed on time per month"
            data={data}
            series={ON_TIME_SERIES}
          />
        )
      }
    >
      <BarChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -16 }}>
        <CartesianGrid vertical={false} stroke="var(--color-border)" />
        <XAxis
          dataKey="month"
          tickFormatter={formatMonthShort}
          tickLine={false}
          axisLine={false}
          tick={AXIS_TICK}
        />
        <YAxis domain={[0, 100]} tickLine={false} axisLine={false} tick={AXIS_TICK} />
        <Tooltip content={OnTimeTooltip} cursor={{ fill: 'var(--color-surface-muted)' }} />
        <Bar
          dataKey="on_time_rate"
          name="On time"
          fill="var(--color-chart-1)"
          radius={[4, 4, 0, 0]}
          maxBarSize={28}
        />
      </BarChart>
    </ChartCard>
  )
}

// ---------------------------------------------------------------------------
// "Projects Progress": % of the tasks created so far that are completed.
// ---------------------------------------------------------------------------

type Progress = ReportOverview['projects_progress'][number]

const PROGRESS_SERIES: Series<Progress>[] = [
  { label: 'Progress', color: 'var(--color-success)', value: (p) => `${p.progress} %` },
]
const ProgressTooltip = tooltipFor(PROGRESS_SERIES)

export function ProgressChart({
  data,
  action,
}: {
  data: Progress[] | undefined
  action?: ReactNode
}) {
  return (
    <ChartCard
      title="Projects Progress"
      description="Completed tasks out of all tasks created so far, at the end of each month."
      action={action}
      loading={!data}
      empty={data?.every((point) => point.progress === 0)}
      emptyText="No completed tasks yet."
      table={
        data && (
          <ChartTable caption="Projects progress per month" data={data} series={PROGRESS_SERIES} />
        )
      }
    >
      <AreaChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -16 }}>
        <defs>
          <linearGradient id="report-progress-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--color-success)" stopOpacity={0.3} />
            <stop offset="100%" stopColor="var(--color-success)" stopOpacity={0.05} />
          </linearGradient>
        </defs>
        <CartesianGrid vertical={false} stroke="var(--color-border)" />
        <XAxis
          dataKey="month"
          tickFormatter={formatMonthShort}
          tickLine={false}
          axisLine={false}
          tick={AXIS_TICK}
        />
        <YAxis domain={[0, 100]} tickLine={false} axisLine={false} tick={AXIS_TICK} />
        <Tooltip
          content={ProgressTooltip}
          cursor={{ stroke: 'var(--color-subtle)', strokeDasharray: '4 4' }}
        />
        <Area
          type="monotone"
          dataKey="progress"
          name="Progress"
          stroke="var(--color-success)"
          strokeWidth={2}
          fill="url(#report-progress-fill)"
          activeDot={ACTIVE_DOT}
        />
      </AreaChart>
    </ChartCard>
  )
}

// ---------------------------------------------------------------------------
// "Worker Activity Rate": tasks completed and people who completed them.
// ---------------------------------------------------------------------------

type Activity = ReportOverview['worker_activity'][number]

const ACTIVITY_SERIES: Series<Activity>[] = [
  { label: 'Completed tasks', color: 'var(--color-chart-1)', value: (p) => p.completed_tasks },
  { label: 'Active members', color: 'var(--color-chart-2)', value: (p) => p.active_members },
]
const ActivityTooltip = tooltipFor(ACTIVITY_SERIES)

export function WorkerActivityChart({ data }: { data: Activity[] | undefined }) {
  return (
    <ChartCard
      title="Worker Activity Rate"
      description="Tasks completed, and how many people completed them, per month."
      legend={ACTIVITY_SERIES}
      loading={!data}
      empty={data?.every((point) => point.completed_tasks === 0)}
      emptyText="Nobody completed a task in this period."
      table={
        data && (
          <ChartTable caption="Worker activity per month" data={data} series={ACTIVITY_SERIES} />
        )
      }
    >
      <LineChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -16 }}>
        <CartesianGrid vertical={false} stroke="var(--color-border)" />
        <XAxis
          dataKey="month"
          tickFormatter={formatMonthShort}
          tickLine={false}
          axisLine={false}
          tick={AXIS_TICK}
        />
        <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={AXIS_TICK} />
        <Tooltip
          content={ActivityTooltip}
          cursor={{ stroke: 'var(--color-subtle)', strokeDasharray: '4 4' }}
        />
        <Line
          type="monotone"
          dataKey="completed_tasks"
          name="Completed tasks"
          stroke="var(--color-chart-1)"
          strokeWidth={2}
          dot={false}
          activeDot={ACTIVE_DOT}
        />
        <Line
          type="monotone"
          dataKey="active_members"
          name="Active members"
          stroke="var(--color-chart-2)"
          strokeWidth={2}
          dot={false}
          activeDot={ACTIVE_DOT}
        />
      </LineChart>
    </ChartCard>
  )
}

// ---------------------------------------------------------------------------
// "My report": tasks I completed per month.
// ---------------------------------------------------------------------------

type Completed = { month: string; completed: number }

const COMPLETED_SERIES: Series<Completed>[] = [
  { label: 'Completed tasks', color: 'var(--color-chart-1)', value: (p) => p.completed },
]
const CompletedTooltip = tooltipFor(COMPLETED_SERIES)

export function CompletedChart({ data }: { data: Completed[] | undefined }) {
  return (
    <ChartCard
      title="Tasks completed"
      description="Tasks you completed, per month."
      loading={!data}
      empty={data?.every((point) => point.completed === 0)}
      emptyText="You didn't complete a task in this period."
      table={
        data && (
          <ChartTable caption="Tasks completed per month" data={data} series={COMPLETED_SERIES} />
        )
      }
    >
      <BarChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -16 }}>
        <CartesianGrid vertical={false} stroke="var(--color-border)" />
        <XAxis
          dataKey="month"
          tickFormatter={formatMonthShort}
          tickLine={false}
          axisLine={false}
          tick={AXIS_TICK}
        />
        <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={AXIS_TICK} />
        <Tooltip content={CompletedTooltip} cursor={{ fill: 'var(--color-surface-muted)' }} />
        <Bar
          dataKey="completed"
          name="Completed tasks"
          fill="var(--color-chart-1)"
          radius={[4, 4, 0, 0]}
          maxBarSize={28}
        />
      </BarChart>
    </ChartCard>
  )
}

// ---------------------------------------------------------------------------
// Shared pieces
// ---------------------------------------------------------------------------

interface ChartCardProps<T> {
  title: string
  description: string
  action?: ReactNode
  legend?: Series<T>[]
  loading: boolean
  empty: boolean | undefined
  emptyText: string
  table: ReactNode
  /** A Recharts chart; ResponsiveContainer sizes it. */
  children: ReactElement
}

function ChartCard<T>({
  title,
  description,
  action,
  legend,
  loading,
  empty,
  emptyText,
  table,
  children,
}: ChartCardProps<T>) {
  return (
    <Card className="flex flex-col">
      <CardHeader title={title} action={action} />
      <p className="-mt-2 mb-3 text-xs text-muted">{description}</p>
      {loading ? (
        <Skeleton className="h-60 w-full" />
      ) : empty ? (
        <EmptyState icon={<BarChart3 />} title={emptyText} className="flex-1" />
      ) : (
        <>
          {legend && (
            <ul className="mb-2 flex gap-4 text-xs text-muted" aria-label="Legend">
              {legend.map((series) => (
                <li key={series.label} className="flex items-center gap-1.5">
                  <span
                    aria-hidden
                    className="h-0.5 w-3 rounded-full"
                    style={{ backgroundColor: series.color }}
                  />
                  {series.label}
                </li>
              ))}
            </ul>
          )}
          <div
            className="h-60 w-full"
            role="img"
            aria-label={`${title} chart. The numbers are in the table below.`}
          >
            <ResponsiveContainer width="100%" height="100%">
              {children}
            </ResponsiveContainer>
          </div>
          {table}
        </>
      )}
    </Card>
  )
}

/** A tooltip bound to its series, made once per chart (not during render). */
function tooltipFor<T extends { month: string }>(series: Series<T>[]) {
  return function BoundTooltip(props: TooltipContentProps<ValueType, NameType>) {
    return <ChartTooltip {...props} series={series} />
  }
}

function ChartTooltip<T extends { month: string }>({
  active,
  payload,
  label,
  series,
}: TooltipContentProps<ValueType, NameType> & { series: Series<T>[] }) {
  const point = payload?.[0]?.payload as T | undefined
  if (!active || !point || typeof label !== 'string') return null
  return (
    <div className="rounded-lg border border-border bg-surface px-3 py-2 text-xs shadow-lg">
      <p className="mb-1 font-medium">{formatMonthLong(label)}</p>
      {series.map((item) => (
        <p key={item.label} className="flex items-center gap-2 text-muted">
          <span
            aria-hidden
            className="size-2 rounded-full"
            style={{ backgroundColor: item.color }}
          />
          {item.label}
          <span className="ms-auto ps-3 font-medium text-foreground">{item.value(point)}</span>
        </p>
      ))}
    </div>
  )
}

/** The same numbers as a table, for screen readers and exact values. */
function ChartTable<T extends { month: string }>({
  caption,
  data,
  series,
}: {
  caption: string
  data: T[]
  series: Series<T>[]
}) {
  return (
    <details className="mt-2 text-xs">
      <summary className="cursor-pointer text-muted hover:text-foreground">Show as table</summary>
      <table className="mt-2 w-full text-start">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr className="text-muted">
            <th scope="col" className="py-1 text-start font-medium">
              Month
            </th>
            {series.map((item) => (
              <th key={item.label} scope="col" className="py-1 text-end font-medium">
                {item.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.map((point) => (
            <tr key={point.month} className="border-t border-border">
              <th scope="row" className="py-1 text-start font-normal">
                {formatMonthLong(point.month)}
              </th>
              {series.map((item) => (
                <td key={item.label} className="py-1 text-end">
                  {item.value(point)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </details>
  )
}
