import { ChevronLeft, ChevronRight } from 'lucide-react'
import type { Pagination as PaginationMeta } from '@/types/api'
import { Button } from './button'

export interface PaginationProps {
  meta: PaginationMeta
  onPageChange: (page: number) => void
  /** e.g. "projects" → "Showing 1–15 of 40 projects" */
  itemLabel?: string
}

/** Previous / next with "Showing 1–15 of 40". Hidden when everything fits on one page. */
export function Pagination({ meta, onPageChange, itemLabel = 'results' }: PaginationProps) {
  const page = meta.current_page ?? 1
  const lastPage = meta.last_page ?? 1
  const perPage = meta.per_page ?? 0
  const total = meta.total ?? 0
  if (lastPage <= 1) return null

  const from = (page - 1) * perPage + 1
  const to = Math.min(page * perPage, total)

  return (
    <nav
      aria-label="Pagination"
      className="flex flex-wrap items-center justify-between gap-3 pt-4 text-sm"
    >
      <p className="text-muted">
        Showing {from}–{to} of {total} {itemLabel}
      </p>
      <div className="flex items-center gap-2">
        <Button
          variant="secondary"
          size="sm"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
        >
          <ChevronLeft /> Previous
        </Button>
        <span className="text-xs text-muted" aria-current="page">
          Page {page} of {lastPage}
        </span>
        <Button
          variant="secondary"
          size="sm"
          disabled={page >= lastPage}
          onClick={() => onPageChange(page + 1)}
        >
          Next <ChevronRight />
        </Button>
      </div>
    </nav>
  )
}
