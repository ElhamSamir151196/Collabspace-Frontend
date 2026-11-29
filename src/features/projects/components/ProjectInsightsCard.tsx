import { CheckCircle2, Lightbulb, RefreshCw, Sparkles, TriangleAlert } from 'lucide-react'
import { useState } from 'react'
import type { ReactNode } from 'react'
import { Alert, Badge, Button, Card, CardHeader, Skeleton } from '@/components/ui'
import type { BadgeTone } from '@/components/ui'
import { useAiStatus } from '@/features/ai/hooks'
import { toApiError } from '@/lib/api/errors'
import { formatDay, formatTime } from '@/lib/format'
import { useProjectInsights, useRefreshProjectInsights } from '../hooks'
import type { ProjectInsights } from '../types'

const HEALTH: Record<ProjectInsights['health'], { label: string; tone: BadgeTone }> = {
  on_track: { label: 'On track', tone: 'success' },
  at_risk: { label: 'At risk', tone: 'warning' },
  off_track: { label: 'Off track', tone: 'danger' },
}

/**
 * AI insights for one project (GET /projects/{slug}/ai-insights).
 * Loaded on request, not on page open: each new insight is an AI call (cached 60 minutes).
 * Hidden when AI is off or the admin did not allow the "projects" module.
 */
export function ProjectInsightsCard({ slug }: { slug: string }) {
  const status = useAiStatus()
  const [requested, setRequested] = useState(false)
  const insights = useProjectInsights(slug, requested)
  const refresh = useRefreshProjectInsights(slug)

  if (!status.data?.enabled || !status.data.allowed_modules.includes('projects')) return null

  const error = refresh.error ?? insights.error
  const errorMessage = error
    ? toApiError(error).status === 503
      ? 'AI insights are not available right now. Please try again later.'
      : toApiError(error).message
    : null
  const data = insights.data
  const loading = insights.isFetching || refresh.isPending

  return (
    <Card className="bg-gradient-to-b from-primary-soft/50 to-surface">
      <CardHeader
        title={
          <span className="flex items-center gap-2">
            <Sparkles className="size-4 text-primary" aria-hidden /> AI Insights
          </span>
        }
        action={
          data && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => refresh.mutate()}
              loading={refresh.isPending}
              aria-label="Generate new insights"
            >
              {!refresh.isPending && <RefreshCw />} Refresh
            </Button>
          )
        }
      />

      {errorMessage && (
        <Alert tone="danger" className="mb-3">
          {errorMessage}
        </Alert>
      )}

      {!requested ? (
        <div className="flex flex-col items-center gap-3 py-4 text-center">
          <p className="max-w-sm text-sm text-muted">
            Get a summary of this project&apos;s health, risks and what to do next.
          </p>
          <Button size="sm" onClick={() => setRequested(true)}>
            <Sparkles /> Generate insights
          </Button>
        </div>
      ) : loading && !data ? (
        <div className="space-y-2" role="status" aria-label="Generating insights">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-3 w-full" />
          <Skeleton className="h-3 w-5/6" />
          <Skeleton className="h-3 w-2/3" />
        </div>
      ) : data ? (
        <div className="space-y-4" aria-busy={loading}>
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={HEALTH[data.health].tone} dot>
              {HEALTH[data.health].label}
            </Badge>
            <span className="text-[11px] text-muted">
              Generated {formatDay(data.generated_at)} {formatTime(data.generated_at)}
            </span>
          </div>
          {data.summary && <p className="text-sm">{data.summary}</p>}
          <InsightList
            title="Highlights"
            icon={<CheckCircle2 className="text-success" />}
            items={data.highlights}
          />
          <InsightList
            title="Risks"
            icon={<TriangleAlert className="text-warning" />}
            items={data.risks}
          />
          <InsightList
            title="Recommendations"
            icon={<Lightbulb className="text-primary" />}
            items={data.recommendations}
          />
        </div>
      ) : null}
    </Card>
  )
}

function InsightList({ title, icon, items }: { title: string; icon: ReactNode; items: string[] }) {
  if (items.length === 0) return null
  return (
    <section>
      <h3 className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold [&_svg]:size-3.5">
        {icon}
        {title}
      </h3>
      <ul className="list-disc space-y-1 ps-5 text-sm text-foreground/90">
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </section>
  )
}
