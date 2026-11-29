import {
  ArrowDownRight,
  ArrowUpRight,
  ClipboardList,
  Clock3,
  FileCheck2,
  Minus,
} from 'lucide-react'
import type { ReactNode } from 'react'
import { Card, Gauge, Progress, Skeleton } from '@/components/ui'
import { formatSignedPercent } from '@/lib/format'
import { cn } from '@/lib/utils'
import type { ColumnStat, RateStat, TaskStats } from '../types'

/** The four cards of the first row: Pending / In Progress / Completed / Completion Rate. */
export function StatCards({ stats }: { stats: TaskStats }) {
  return (
    <>
      <ColumnCard
        title="Pending Tasks"
        stat={stats.pending}
        icon={<Clock3 />}
        iconClass="bg-warning-soft text-warning"
        tone="warning"
      />
      <ColumnCard
        title="In Progress"
        stat={stats.in_progress}
        icon={<ClipboardList />}
        iconClass="bg-primary-soft text-primary"
        tone="primary"
      />
      <ColumnCard
        title="Completed"
        stat={stats.completed}
        icon={<FileCheck2 />}
        iconClass="bg-success-soft text-success"
        tone="success"
      />
      <CompletionRateCard rate={stats.completion_rate} />
    </>
  )
}

function ColumnCard({
  title,
  stat,
  icon,
  iconClass,
  tone,
}: {
  title: string
  stat: ColumnStat
  icon: ReactNode
  iconClass: string
  tone: 'primary' | 'success' | 'warning'
}) {
  const share = stat.total > 0 ? (stat.count / stat.total) * 100 : 0

  return (
    <Card className="flex flex-col gap-3">
      <div className="flex items-start justify-between gap-2">
        <h2 className="text-sm font-medium">{title}</h2>
        <span className={cn('rounded-lg p-1.5 [&_svg]:size-4', iconClass)} aria-hidden>
          {icon}
        </span>
      </div>
      <div className="flex items-end gap-3">
        <p className="text-3xl leading-none font-semibold">{stat.count}</p>
        <Trend value={stat.trend} />
      </div>
      <div>
        <p className="mb-1 text-end text-[11px] text-muted">
          {stat.count}/{stat.total}
        </p>
        <Progress
          value={share}
          tone={tone}
          label={`${title}: ${stat.count} of ${stat.total} tasks`}
        />
      </div>
    </Card>
  )
}

function CompletionRateCard({ rate }: { rate: RateStat }) {
  return (
    <Card className="flex items-center justify-between gap-3">
      <div className="flex flex-col gap-3">
        <h2 className="text-sm font-medium">Completion Rate</h2>
        <p className="text-3xl leading-none font-semibold">{rate.value}%</p>
        <Trend value={rate.change} unit=" pts" />
      </div>
      <Gauge value={rate.value} hideValue size={96} label="Completion rate" />
    </Card>
  )
}

/** "↗ +9% from last month"; the backend sends null when last month had nothing to compare. */
function Trend({ value, unit = '%' }: { value: number | null; unit?: string }) {
  if (value === null) {
    return <p className="text-[11px] text-muted">New this month</p>
  }
  const Icon = value > 0 ? ArrowUpRight : value < 0 ? ArrowDownRight : Minus
  return (
    <p className="flex items-center gap-1 text-[11px] text-muted">
      <Icon
        aria-hidden
        className={cn('size-3.5', value > 0 && 'text-success', value < 0 && 'text-danger')}
      />
      {formatSignedPercent(value, unit)} from last month
    </p>
  )
}

export function StatCardsSkeleton() {
  return (
    <>
      {Array.from({ length: 4 }, (_, index) => (
        <Card key={index} className="flex flex-col gap-3">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-8 w-16" />
          <Skeleton className="h-1.5 w-full" />
        </Card>
      ))}
    </>
  )
}
