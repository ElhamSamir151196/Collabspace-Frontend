import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react'
import { Card, Skeleton } from '@/components/ui'
import { formatSignedPercent } from '@/lib/format'
import { cn } from '@/lib/utils'
import type { RateChange, ReportOverview } from '../types'

const CARDS = [
  {
    key: 'task_completion_rate',
    title: 'Task Completion Rate',
    hint: 'Tasks completed out of all tasks in the period.',
  },
  {
    key: 'project_completion_rate',
    title: 'Projects Completion Rate',
    hint: 'Projects completed out of all projects.',
  },
  {
    key: 'team_activity_rate',
    title: 'Teams Activity Rate',
    hint: 'Team members who completed at least one task.',
  },
] as const

/** The first row of the Figma "Reports" page. */
export function RateCards({ overview }: { overview: ReportOverview | undefined }) {
  return (
    <>
      {CARDS.map((card) => (
        <Card key={card.key} className="flex flex-col gap-2">
          <h2 className="text-base font-medium" title={card.hint}>
            {card.title}
          </h2>
          {overview ? <RateValue rate={overview[card.key]} /> : <Skeleton className="h-14 w-32" />}
        </Card>
      ))}
    </>
  )
}

function RateValue({ rate }: { rate: RateChange }) {
  const tone = rate.change > 0 ? 'text-success' : rate.change < 0 ? 'text-danger' : 'text-muted'
  const Icon = rate.change > 0 ? ArrowUpRight : rate.change < 0 ? ArrowDownRight : Minus
  return (
    <>
      <p className="text-4xl font-semibold tracking-tight">{rate.value} %</p>
      <p className="flex items-center gap-1 text-xs text-muted">
        <span className={cn('inline-flex items-center gap-0.5 font-medium', tone)}>
          <Icon className="size-3.5" aria-hidden />
          {formatSignedPercent(rate.change)}
        </span>
        from the previous period
        <span className="sr-only">(was {rate.previous} %)</span>
      </p>
    </>
  )
}
