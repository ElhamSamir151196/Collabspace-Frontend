import { Clock, Search, SearchX, X } from 'lucide-react'
import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link } from 'react-router'
import { PageHeader } from '@/app/layout/PageHeader'
import { Button, Card, EmptyState, ErrorState, Input, Skeleton } from '@/components/ui'
import { useUrlParams } from '@/lib/url-state'
import { cn } from '@/lib/utils'
import { ResultRow } from '../components/ResultRow'
import {
  MIN_QUERY,
  useClearSearchHistory,
  useRemoveSearchHistory,
  useSearch,
  useSearchHistory,
} from '../hooks'
import { resultLink, SECTION_LABELS, SECTION_ORDER } from '../links'
import type { SearchSection } from '../types'

/**
 * /search?q=…&type=… — every section's results (up to 20 each), with a filter by
 * section. Without a query: the recent searches. Searches made here are saved.
 */
export function SearchPage() {
  const { params, set } = useUrlParams()
  const q = (params.get('q') ?? '').trim()
  const type = params.get('type') as SearchSection | null

  const results = useSearch({ q, types: type ? [type] : undefined, limit: 20 })
  const valid = q.length >= MIN_QUERY

  const sections = SECTION_ORDER.filter((section) => (results.data?.[section]?.length ?? 0) > 0)
  const total = sections.reduce((sum, section) => sum + (results.data?.[section]?.length ?? 0), 0)

  return (
    <>
      <PageHeader title="Search" />

      {/* New key per query: the box shows the query the URL now has (e.g. from the top bar). */}
      <SearchForm key={q} initial={q} onSearch={(value) => set('q', value || undefined)} />

      {valid && (
        <div role="tablist" aria-label="Sections" className="mb-5 flex flex-wrap gap-2">
          {([null, ...SECTION_ORDER] as const).map((section) => (
            <button
              key={section ?? 'all'}
              type="button"
              role="tab"
              aria-selected={type === section}
              onClick={() => set('type', section ?? undefined)}
              className={cn(
                'rounded-full px-3 py-1 text-xs font-medium transition-colors',
                type === section
                  ? 'bg-primary text-white'
                  : 'bg-surface-muted text-muted hover:text-foreground',
              )}
            >
              {section ? SECTION_LABELS[section] : 'All'}
            </button>
          ))}
        </div>
      )}

      {!valid ? (
        <RecentSearches onPick={(query) => set('q', query)} />
      ) : results.error && !results.data ? (
        <Card>
          <ErrorState error={results.error} onRetry={() => void results.refetch()} />
        </Card>
      ) : !results.data ? (
        <div className="grid gap-4 md:grid-cols-2">
          {Array.from({ length: 4 }, (_, index) => (
            <Skeleton key={index} className="h-40 rounded-card" />
          ))}
        </div>
      ) : total === 0 ? (
        <Card>
          <EmptyState
            icon={<SearchX />}
            title={`No results for “${q}”`}
            description="Try other words, or another section."
          />
        </Card>
      ) : (
        <>
          <p className="mb-3 text-sm text-muted" aria-live="polite">
            {total} result{total === 1 ? '' : 's'} for “{q}”
          </p>
          <div className="grid items-start gap-4 md:grid-cols-2" aria-busy={results.isFetching}>
            {sections.map((section) => (
              <Card key={section}>
                <h2 className="mb-2 text-sm font-semibold">
                  {SECTION_LABELS[section]}
                  <span className="ms-1 font-normal text-muted">
                    ({results.data?.[section]?.length})
                  </span>
                </h2>
                <ul className="flex flex-col">
                  {results.data?.[section]?.map((result) => {
                    const link = resultLink(result)
                    return (
                      <li key={`${result.type}-${result.id}`}>
                        {link ? (
                          <Link
                            to={link}
                            className="block rounded-lg px-2 py-2 hover:bg-surface-muted"
                          >
                            <ResultRow result={result} />
                          </Link>
                        ) : (
                          <div className="px-2 py-2">
                            <ResultRow result={result} />
                          </div>
                        )}
                      </li>
                    )
                  })}
                </ul>
              </Card>
            ))}
          </div>
        </>
      )}
    </>
  )
}

function SearchForm({ initial, onSearch }: { initial: string; onSearch: (q: string) => void }) {
  const [text, setText] = useState(initial)
  const submit = (event: FormEvent) => {
    event.preventDefault()
    onSearch(text.trim())
  }
  return (
    <form role="search" onSubmit={submit} className="mb-4 flex gap-2">
      <div className="flex-1">
        <Input
          type="search"
          aria-label="Search"
          placeholder="Search projects, tasks, meetings, people…"
          leadingIcon={<Search />}
          value={text}
          onChange={(event) => setText(event.target.value)}
        />
      </div>
      <Button type="submit">Search</Button>
    </form>
  )
}

function RecentSearches({ onPick }: { onPick: (query: string) => void }) {
  const history = useSearchHistory()
  const remove = useRemoveSearchHistory()
  const clear = useClearSearchHistory()

  return (
    <Card>
      <div className="mb-2 flex items-center justify-between">
        <h2 className="text-sm font-semibold">Recent Searches</h2>
        {(history.data?.length ?? 0) > 0 && (
          <Button variant="link" size="sm" onClick={() => clear.mutate()}>
            Clear all
          </Button>
        )}
      </div>
      {!history.data ? (
        <Skeleton className="h-24 w-full" />
      ) : history.data.length === 0 ? (
        <p className="py-4 text-sm text-muted">
          Type at least {MIN_QUERY} characters to search projects, tasks, meetings, files, messages,
          teams and people.
        </p>
      ) : (
        <ul className="flex flex-col">
          {history.data.map((item) => (
            <li
              key={item.id}
              className="flex items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-surface-muted"
            >
              <Clock className="size-4 text-subtle" aria-hidden />
              <button
                type="button"
                className="flex-1 text-start text-sm"
                onClick={() => onPick(item.query)}
              >
                {item.query}
              </button>
              <button
                type="button"
                className="rounded p-1 text-muted hover:text-danger"
                aria-label={`Remove "${item.query}" from recent searches`}
                onClick={() => remove.mutate(item)}
              >
                <X className="size-3.5" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}
