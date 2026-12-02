import { Clock, Search, X } from 'lucide-react'
import { useId, useRef, useState } from 'react'
import type { FormEvent, KeyboardEvent, ReactNode } from 'react'
import { useNavigate } from 'react-router'
import { Spinner } from '@/components/ui'
import { useDebouncedValue } from '@/lib/hooks'
import { cn } from '@/lib/utils'
import {
  MIN_QUERY,
  useClearSearchHistory,
  useRemoveSearchHistory,
  useSearch,
  useSearchHistory,
} from '../hooks'
import { resultLink, SECTION_LABELS, SECTION_ORDER } from '../links'
import type { SearchResult } from '../types'
import { ResultRow } from './ResultRow'

type Option =
  | { kind: 'recent'; key: string; query: string }
  | { kind: 'result'; key: string; result: SearchResult; link: string | null }
  | { kind: 'all'; key: string; query: string }

/**
 * Top-bar search (Figma "Search" + "Recent Searches"):
 * - empty and focused: recent searches (remove one / clear all);
 * - 2+ characters: live suggestions per section (not saved to history);
 * - Enter: the full results page, which saves the search.
 * Keyboard: ↑ / ↓ move, Enter opens, Esc closes. An ARIA combobox.
 */
export function GlobalSearchBox() {
  const navigate = useNavigate()
  const id = useId()
  const listId = `${id}-list`
  const input = useRef<HTMLInputElement>(null)
  const [text, setText] = useState('')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)

  const term = useDebouncedValue(text.trim(), 250)
  const typing = term.length >= MIN_QUERY
  const suggestions = useSearch({ q: term, limit: 3, save: false }, open && typing)
  const history = useSearchHistory(open)
  const removeHistory = useRemoveSearchHistory()
  const clearHistory = useClearSearchHistory()

  // One flat list for keyboard navigation, in the order it is shown.
  const options: Option[] = typing
    ? [
        ...SECTION_ORDER.flatMap((section) =>
          (suggestions.data?.[section] ?? []).map((result): Option => ({
            kind: 'result',
            key: `${result.type}-${result.id}`,
            result,
            link: resultLink(result),
          })),
        ),
        { kind: 'all', key: 'all', query: term },
      ]
    : (history.data ?? []).map((item) => ({
        kind: 'recent',
        key: `recent-${item.id}`,
        query: item.query,
      }))

  const close = () => {
    setOpen(false)
    setActive(-1)
  }

  const goToResults = (query: string) => {
    const q = query.trim()
    if (q.length < MIN_QUERY) return
    close()
    input.current?.blur()
    navigate(`/search?q=${encodeURIComponent(q)}`)
  }

  const choose = (option: Option) => {
    if (option.kind === 'result') {
      if (!option.link) return
      close()
      input.current?.blur()
      navigate(option.link)
    } else {
      setText(option.query)
      goToResults(option.query)
    }
  }

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      setOpen(true)
      const step = event.key === 'ArrowDown' ? 1 : -1
      setActive((index) =>
        options.length === 0 ? -1 : (index + step + options.length) % options.length,
      )
    } else if (event.key === 'Escape') {
      close()
    }
  }

  const onSubmit = (event: FormEvent) => {
    event.preventDefault()
    const option = active >= 0 ? options[active] : undefined
    if (option) choose(option)
    else goToResults(text)
  }

  const activeOption = active >= 0 ? options[active] : undefined
  const showPanel = open && (typing || (history.data?.length ?? 0) > 0)

  return (
    <form role="search" onSubmit={onSubmit} className="relative hidden md:block">
      <label htmlFor={id} className="sr-only">
        Search projects, tasks, people and more
      </label>
      <Search
        aria-hidden
        className="pointer-events-none absolute inset-y-0 start-3 my-auto size-4 text-muted"
      />
      <input
        ref={input}
        id={id}
        type="search"
        role="combobox"
        aria-expanded={showPanel}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={activeOption ? `${listId}-${activeOption.key}` : undefined}
        autoComplete="off"
        value={text}
        onChange={(event) => {
          setText(event.target.value)
          setOpen(true)
          setActive(-1)
        }}
        onFocus={() => setOpen(true)}
        // Delay so a click inside the panel lands before it closes.
        onBlur={() => window.setTimeout(close, 150)}
        onKeyDown={onKeyDown}
        placeholder="Search"
        className="h-9 w-56 rounded-full bg-surface-muted ps-9 pe-3 text-sm placeholder:text-muted focus-visible:bg-surface focus-visible:ring-2 focus-visible:ring-primary/20 focus-visible:outline-none xl:w-72"
      />

      {showPanel && (
        <div
          className="absolute end-0 top-full z-50 mt-2 w-[24rem] max-w-[calc(100vw-2rem)] rounded-card border border-border bg-surface p-2 shadow-lg"
          role="presentation"
          // Keep focus in the input while clicking options.
          onMouseDown={(event) => event.preventDefault()}
        >
          {!typing && (
            <div className="flex items-center justify-between px-2 pt-1 pb-2">
              <p className="text-xs font-medium text-muted">Recent Searches</p>
              <button
                type="button"
                className="text-xs text-primary hover:underline"
                onClick={() => clearHistory.mutate()}
              >
                Clear all
              </button>
            </div>
          )}

          <div
            id={listId}
            role="listbox"
            aria-label="Search suggestions"
            className="max-h-96 overflow-y-auto"
          >
            {typing && suggestions.isFetching && !suggestions.data && (
              <div className="flex justify-center py-4">
                <Spinner label="Searching" />
              </div>
            )}
            {typing && suggestions.data && options.length === 1 && (
              <p className="px-2 py-3 text-sm text-muted">No matches for “{term}”.</p>
            )}

            {typing
              ? SECTION_ORDER.map((section) => {
                  const results = suggestions.data?.[section] ?? []
                  if (results.length === 0) return null
                  return (
                    <div
                      key={section}
                      role="group"
                      aria-label={SECTION_LABELS[section]}
                      className="mb-1"
                    >
                      <p className="px-2 pt-2 pb-1 text-[11px] font-semibold text-subtle uppercase">
                        {SECTION_LABELS[section]}
                      </p>
                      {results.map((result) => {
                        const key = `${result.type}-${result.id}`
                        const index = options.findIndex((option) => option.key === key)
                        return (
                          <OptionRow
                            key={key}
                            id={`${listId}-${key}`}
                            active={index === active}
                            disabled={!resultLink(result)}
                            onHover={() => setActive(index)}
                            onChoose={() => choose(options[index]!)}
                          >
                            <ResultRow result={result} />
                          </OptionRow>
                        )
                      })}
                    </div>
                  )
                })
              : options.map((option, index) =>
                  option.kind === 'recent' ? (
                    <OptionRow
                      key={option.key}
                      id={`${listId}-${option.key}`}
                      active={index === active}
                      onHover={() => setActive(index)}
                      onChoose={() => choose(option)}
                      trailing={
                        <button
                          type="button"
                          className="rounded p-1 text-muted hover:text-danger"
                          aria-label={`Remove "${option.query}" from recent searches`}
                          onClick={(event) => {
                            event.stopPropagation()
                            const item = history.data?.find(
                              (entry) => `recent-${entry.id}` === option.key,
                            )
                            if (item) removeHistory.mutate(item)
                          }}
                        >
                          <X className="size-3.5" />
                        </button>
                      }
                    >
                      <span className="flex items-center gap-2 text-sm">
                        <Clock className="size-4 text-subtle" aria-hidden />
                        {option.query}
                      </span>
                    </OptionRow>
                  ) : null,
                )}

            {typing && (
              <OptionRow
                id={`${listId}-all`}
                active={options[active]?.kind === 'all'}
                onHover={() => setActive(options.length - 1)}
                onChoose={() => goToResults(term)}
              >
                <span className="text-sm font-medium text-primary">
                  See all results for “{term}”
                </span>
              </OptionRow>
            )}
          </div>
        </div>
      )}
    </form>
  )
}

function OptionRow({
  id,
  active,
  disabled,
  onHover,
  onChoose,
  trailing,
  children,
}: {
  id: string
  active: boolean
  disabled?: boolean
  onHover: () => void
  onChoose: () => void
  trailing?: ReactNode
  children: ReactNode
}) {
  return (
    // Keyboard selection happens in the input (aria-activedescendant).
    <div
      id={id}
      role="option"
      tabIndex={-1}
      aria-selected={active}
      aria-disabled={disabled || undefined}
      onMouseEnter={onHover}
      onClick={() => !disabled && onChoose()}
      onKeyDown={(event) => event.key === 'Enter' && !disabled && onChoose()}
      className={cn(
        'flex cursor-pointer items-center justify-between gap-2 rounded-lg px-2 py-1.5',
        active && 'bg-surface-muted',
        disabled && 'cursor-default opacity-70',
      )}
    >
      {children}
      {trailing}
    </div>
  )
}
