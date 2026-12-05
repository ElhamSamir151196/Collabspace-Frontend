import { RefreshCw, Sparkles } from 'lucide-react'
import { Button, EmptyState, ErrorState, Skeleton } from '@/components/ui'
import { formatRelative } from '@/lib/format'
import { notify } from '@/lib/notify'
import { useGenerateMeetingSummary, useMeetingSummary } from '../hooks'
import type { Meeting, MeetingSummary } from '../types'

/**
 * "AI Generate Summary": from the transcript, the notes and the description.
 * Generating is for the meeting's creator and the project's managers (`can.update`
 * covers managers; the API also allows the creator).
 */
export function SummaryPanel({ meeting }: { meeting: Meeting }) {
  const summary = useMeetingSummary(meeting.id)
  const generate = useGenerateMeetingSummary(meeting.id)
  const canGenerate = Boolean(meeting.can?.manage_content || meeting.can?.update)

  const onGenerate = () =>
    generate.mutate(undefined, {
      onSuccess: ({ message }) => notify.success(message ?? 'Summary generated.'),
    })

  if (summary.error) {
    return <ErrorState error={summary.error} onRetry={() => void summary.refetch()} />
  }
  if (summary.isPending) return <Skeleton className="h-48 w-full" />

  if (!summary.data) {
    return (
      <EmptyState
        icon={<Sparkles />}
        title="No summary yet"
        description={
          canGenerate
            ? 'Generate one from the transcript, notes and description.'
            : 'The organizer can generate a summary after the meeting.'
        }
        action={
          canGenerate && (
            <Button onClick={onGenerate} loading={generate.isPending}>
              <Sparkles /> Generate summary
            </Button>
          )
        }
      />
    )
  }

  return (
    <div aria-busy={generate.isPending}>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-base font-semibold">AI Generated Summary</h3>
        {canGenerate && (
          <Button variant="secondary" size="sm" onClick={onGenerate} loading={generate.isPending}>
            <RefreshCw /> Regenerate
          </Button>
        )}
      </div>
      <SummaryBody summary={summary.data} />
    </div>
  )
}

function SummaryBody({ summary }: { summary: MeetingSummary }) {
  return (
    <div className="space-y-4 text-sm">
      {summary.summary && <p className="leading-relaxed text-foreground">{summary.summary}</p>}
      <SummaryList title="Key Points" items={summary.key_points} />
      <SummaryList title="Decisions" items={summary.decisions} />
      {summary.action_items && summary.action_items.length > 0 && (
        <section>
          <h4 className="mb-1.5 font-semibold">Action Items</h4>
          <ul className="list-disc space-y-1 ps-5">
            {summary.action_items.map((item, index) => (
              <li key={index}>
                {item.task}
                {item.owner && <span className="text-muted"> — {item.owner}</span>}
              </li>
            ))}
          </ul>
        </section>
      )}
      <SummaryList title="Risks" items={summary.risks} />
      <SummaryList title="Next Steps" items={summary.next_steps} />
      {summary.generated_at && (
        <p className="text-xs text-muted">
          Generated {formatRelative(summary.generated_at)}
          {summary.generated_by && ` by ${summary.generated_by.name}`}
        </p>
      )}
    </div>
  )
}

function SummaryList({ title, items }: { title: string; items: string[] | null }) {
  if (!items || items.length === 0) return null
  return (
    <section>
      <h4 className="mb-1.5 font-semibold">{title}</h4>
      <ul className="list-disc space-y-1 ps-5">
        {items.map((item, index) => (
          <li key={index}>{item}</li>
        ))}
      </ul>
    </section>
  )
}
