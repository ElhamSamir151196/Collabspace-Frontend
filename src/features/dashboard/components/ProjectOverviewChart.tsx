import { BarChart3 } from 'lucide-react'
import { useState } from 'react'
import {
  Area,
  AreaChart,
  CartesianGrid,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import type { TooltipContentProps } from 'recharts'
import type { NameType, ValueType } from 'recharts/types/component/DefaultTooltipContent'
import { Card, CardHeader, EmptyState, Select } from '@/components/ui'
import { formatMonthLong, formatMonthShort } from '@/lib/format'
import type { MonthlyPoint } from '../types'

const SERIES = [
  { key: 'created', label: 'Created', color: 'var(--color-chart-1)' },
  { key: 'completed', label: 'Completed', color: 'var(--color-chart-2)' },
] as const

export interface ProjectOverviewChartProps {
  data: MonthlyPoint[]
  year: number
  onYearChange: (year: number) => void
}

/** "Project overview": tasks created and completed per month of the selected year. */
export function ProjectOverviewChart({ data, year, onYearChange }: ProjectOverviewChartProps) {
  // Read once per mount: the clock is not part of render.
  const [thisYear] = useState(() => new Date().getFullYear())
  const years = [thisYear, thisYear - 1, thisYear - 2].map((value) => ({
    value: String(value),
    label: value === thisYear ? 'This Year' : String(value),
  }))
  const isEmpty = data.every((point) => point.created === 0 && point.completed === 0)

  return (
    <Card className="flex flex-col">
      <CardHeader
        title="Project overview"
        action={
          <Select
            variant="pill"
            aria-label="Year"
            options={years}
            value={String(year)}
            onChange={(event) => onYearChange(Number(event.target.value))}
          />
        }
      />

      {isEmpty ? (
        <EmptyState
          icon={<BarChart3 />}
          title="No task activity this year"
          description="Created and completed tasks will appear here month by month."
          className="flex-1"
        />
      ) : (
        <>
          <Legend />
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -16 }}>
                <defs>
                  <linearGradient id="created-fill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--color-chart-1)" stopOpacity={0.18} />
                    <stop offset="100%" stopColor="var(--color-chart-1)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid vertical={false} stroke="var(--color-border)" />
                <XAxis
                  dataKey="month"
                  tickFormatter={formatMonthShort}
                  tickLine={false}
                  axisLine={false}
                  tick={{ fontSize: 11, fill: 'var(--color-muted)' }}
                />
                <YAxis
                  allowDecimals={false}
                  tickLine={false}
                  axisLine={false}
                  tick={{ fontSize: 11, fill: 'var(--color-muted)' }}
                />
                <Tooltip
                  content={ChartTooltip}
                  cursor={{ stroke: 'var(--color-subtle)', strokeDasharray: '4 4' }}
                />
                <Area
                  type="monotone"
                  dataKey="created"
                  name="Created"
                  stroke="var(--color-chart-1)"
                  strokeWidth={2}
                  fill="url(#created-fill)"
                  activeDot={{ r: 4, strokeWidth: 2, stroke: 'var(--color-surface)' }}
                />
                <Line
                  type="monotone"
                  dataKey="completed"
                  name="Completed"
                  stroke="var(--color-chart-2)"
                  strokeWidth={2}
                  dot={false}
                  activeDot={{ r: 4, strokeWidth: 2, stroke: 'var(--color-surface)' }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <ChartTable data={data} year={year} />
        </>
      )}
    </Card>
  )
}

function Legend() {
  return (
    <ul className="mb-2 flex gap-4 text-xs text-muted" aria-label="Legend">
      {SERIES.map((series) => (
        <li key={series.key} className="flex items-center gap-1.5">
          <span
            aria-hidden
            className="h-0.5 w-3 rounded-full"
            style={{ backgroundColor: series.color }}
          />
          {series.label}
        </li>
      ))}
    </ul>
  )
}

function ChartTooltip({ active, payload, label }: TooltipContentProps<ValueType, NameType>) {
  if (!active || !payload?.length || typeof label !== 'string') return null
  return (
    <div className="rounded-lg border border-border bg-surface px-3 py-2 text-xs shadow-lg">
      <p className="mb-1 font-medium">{formatMonthLong(label)}</p>
      {SERIES.map((series) => {
        const entry = payload.find((item) => item.dataKey === series.key)
        return (
          <p key={series.key} className="flex items-center gap-2 text-muted">
            <span
              aria-hidden
              className="size-2 rounded-full"
              style={{ backgroundColor: series.color }}
            />
            {series.label}
            <span className="ms-auto ps-3 font-medium text-foreground">
              {String(entry?.value ?? 0)}
            </span>
          </p>
        )
      })}
    </div>
  )
}

/** The same numbers as a table, for screen readers and anyone who prefers exact values. */
function ChartTable({ data, year }: { data: MonthlyPoint[]; year: number }) {
  return (
    <details className="mt-2 text-xs">
      <summary className="cursor-pointer text-muted hover:text-foreground">Show as table</summary>
      <table className="mt-2 w-full text-start">
        <caption className="sr-only">Tasks created and completed per month in {year}</caption>
        <thead>
          <tr className="text-muted">
            <th scope="col" className="py-1 text-start font-medium">
              Month
            </th>
            <th scope="col" className="py-1 text-end font-medium">
              Created
            </th>
            <th scope="col" className="py-1 text-end font-medium">
              Completed
            </th>
          </tr>
        </thead>
        <tbody>
          {data.map((point) => (
            <tr key={point.month} className="border-t border-border">
              <th scope="row" className="py-1 text-start font-normal">
                {formatMonthLong(point.month)}
              </th>
              <td className="py-1 text-end">{point.created}</td>
              <td className="py-1 text-end">{point.completed}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </details>
  )
}
