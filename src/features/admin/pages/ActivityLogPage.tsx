import { History, Search } from 'lucide-react'
import { PageHeader } from '@/app/layout/PageHeader'
import {
  Avatar,
  Badge,
  Card,
  EmptyState,
  ErrorState,
  Input,
  Pagination,
  Select,
  Skeleton,
} from '@/components/ui'
import type { BadgeTone } from '@/components/ui'
import { formatRelative } from '@/lib/format'
import { useUrlParams, useUrlSearch } from '@/lib/url-state'
import { useActivityLog } from '../hooks'
import type { Activity } from '../types'

/**
 * The models that log their changes, by log name (useLogName in the backend).
 * `subject_type` needs a `subject_id` too (one item's history), so the type filter is `log`.
 */
const LOG_OPTIONS = [
  { value: 'projects', label: 'Projects' },
  { value: 'tasks', label: 'Tasks' },
  { value: 'teams', label: 'Teams' },
  { value: 'meetings', label: 'Meetings' },
  { value: 'users', label: 'Users' },
]

const EVENT_OPTIONS = [
  { value: 'created', label: 'Created' },
  { value: 'updated', label: 'Updated' },
  { value: 'deleted', label: 'Deleted' },
]

const EVENT_TONE: Record<string, BadgeTone> = {
  created: 'success',
  updated: 'primary',
  deleted: 'danger',
}

const dateTime = new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeStyle: 'short' })

/** /admin/activity-log?search=&log=&event=&from=&to=&page= — activity-log.view */
export function ActivityLogPage() {
  const { params, set } = useUrlParams()
  const search = useUrlSearch()
  const log = params.get('log') ?? undefined
  const event = params.get('event') ?? undefined
  const from = params.get('from') ?? undefined
  const to = params.get('to') ?? undefined
  const page = Math.max(1, Number(params.get('page')) || 1)

  const activity = useActivityLog({
    search: search.value || undefined,
    log,
    event,
    from,
    to,
    page,
    per_page: 25,
  })

  return (
    <>
      <PageHeader title="Activity log" />

      <div className="mb-4 flex flex-wrap items-end gap-2">
        <div className="w-full sm:w-64">
          <Input
            type="search"
            aria-label="Search activity"
            placeholder="Search descriptions"
            leadingIcon={<Search />}
            value={search.text}
            onChange={(e) => search.setText(e.target.value)}
          />
        </div>
        <Select
          variant="pill"
          aria-label="Type"
          placeholder="Everything"
          options={LOG_OPTIONS}
          value={log ?? ''}
          onChange={(e) => set('log', e.target.value || undefined)}
        />
        <Select
          variant="pill"
          aria-label="Event"
          placeholder="All events"
          options={EVENT_OPTIONS}
          value={event ?? ''}
          onChange={(e) => set('event', e.target.value || undefined)}
        />
        <label className="flex items-center gap-1.5 text-xs text-muted">
          From
          <input
            type="date"
            value={from ?? ''}
            max={to}
            onChange={(e) => set('from', e.target.value || undefined)}
            className="h-8 rounded-full border border-border bg-surface px-3 text-xs text-foreground"
          />
        </label>
        <label className="flex items-center gap-1.5 text-xs text-muted">
          To
          <input
            type="date"
            value={to ?? ''}
            min={from}
            onChange={(e) => set('to', e.target.value || undefined)}
            className="h-8 rounded-full border border-border bg-surface px-3 text-xs text-foreground"
          />
        </label>
      </div>

      <Card className="p-2">
        {activity.error && !activity.data ? (
          <ErrorState error={activity.error} onRetry={() => void activity.refetch()} />
        ) : !activity.data ? (
          <div className="space-y-2 p-2">
            {Array.from({ length: 8 }, (_, index) => (
              <Skeleton key={index} className="h-14 w-full" />
            ))}
          </div>
        ) : activity.data.items.length === 0 ? (
          <EmptyState
            icon={<History />}
            title="No activity found"
            description="Try other filters."
          />
        ) : (
          <>
            <ol className="divide-y divide-border" aria-busy={activity.isFetching}>
              {activity.data.items.map((entry) => (
                <li key={entry.id}>
                  <ActivityRow activity={entry} />
                </li>
              ))}
            </ol>
            <div className="px-2">
              <Pagination
                meta={activity.data.pagination}
                itemLabel="entries"
                onPageChange={(next) => set('page', next > 1 ? String(next) : undefined)}
              />
            </div>
          </>
        )}
      </Card>
    </>
  )
}

function ActivityRow({ activity }: { activity: Activity }) {
  const changes = readChanges(activity.properties, activity.event)
  const header = (
    <span className="flex min-w-0 flex-1 items-center gap-3">
      <Avatar
        name={activity.causer?.name ?? 'System'}
        src={activity.causer?.avatar_url}
        size="sm"
      />
      <span className="min-w-0 flex-1">
        <span className="block text-sm">
          <span className="font-medium">{activity.causer?.name ?? 'System'}</span>{' '}
          <span className="text-muted">{activity.description}</span>
        </span>
        <span className="flex flex-wrap items-center gap-2 text-xs text-muted">
          {activity.event && (
            <Badge tone={EVENT_TONE[activity.event] ?? 'neutral'}>{activity.event}</Badge>
          )}
          {activity.subject && (
            <span>
              {activity.subject.type} #{activity.subject.id}
            </span>
          )}
          {activity.created_at && (
            <time
              dateTime={activity.created_at}
              title={dateTime.format(new Date(activity.created_at))}
            >
              {formatRelative(activity.created_at)}
            </time>
          )}
        </span>
      </span>
    </span>
  )

  if (changes.length === 0) return <div className="flex px-3 py-3">{header}</div>

  return (
    <details className="group px-3 py-3">
      <summary className="flex cursor-pointer list-none items-center gap-2 [&::-webkit-details-marker]:hidden">
        {header}
        <span className="shrink-0 text-xs text-primary group-open:hidden">Show changes</span>
        <span className="hidden shrink-0 text-xs text-primary group-open:inline">Hide</span>
      </summary>
      <table className="mt-3 w-full text-xs">
        <caption className="sr-only">Changed fields</caption>
        <thead>
          <tr className="text-muted">
            <th scope="col" className="py-1 text-start font-medium">
              Field
            </th>
            <th scope="col" className="py-1 text-start font-medium">
              Before
            </th>
            <th scope="col" className="py-1 text-start font-medium">
              After
            </th>
          </tr>
        </thead>
        <tbody>
          {changes.map((change) => (
            <tr key={change.field} className="border-t border-border align-top">
              <th scope="row" className="py-1 pe-3 text-start font-normal text-muted">
                {change.field}
              </th>
              <td className="py-1 pe-3 break-all text-danger">{change.before}</td>
              <td className="py-1 break-all text-success">{change.after}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </details>
  )
}

function show(value: unknown): string {
  if (value === undefined) return ''
  if (value === null) return '—'
  if (typeof value === 'object') return JSON.stringify(value)
  return String(value)
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/**
 * The "before / after" rows of an entry:
 * - model changes: { attributes: {new values}, old: {values before} } — one row per field;
 * - custom events (e.g. role_changed): { old: "team_member", new: "project_manager" } — one row;
 * - anything else: each property as a row.
 */
function readChanges(properties: Activity['properties'], event: string | null) {
  if (!isRecord(properties)) return []
  const after = properties.attributes ?? properties.new
  const before = properties.old
  if (isRecord(after) || isRecord(before)) {
    const next = isRecord(after) ? after : {}
    const prev = isRecord(before) ? before : {}
    const fields = [...new Set([...Object.keys(next), ...Object.keys(prev)])]
    return fields.map((field) => ({ field, before: show(prev[field]), after: show(next[field]) }))
  }
  if (after !== undefined || before !== undefined) {
    return [{ field: event ?? 'value', before: show(before), after: show(after) }]
  }
  return Object.entries(properties).map(([field, value]) => ({
    field,
    before: '',
    after: show(value),
  }))
}
