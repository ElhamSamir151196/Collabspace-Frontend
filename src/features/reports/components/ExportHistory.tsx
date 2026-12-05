import { Download, FileText, Trash2 } from 'lucide-react'
import { useState } from 'react'
import {
  Button,
  Card,
  CardHeader,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  Pagination,
  Skeleton,
} from '@/components/ui'
import { formatDate, formatRelative } from '@/lib/format'
import { notify } from '@/lib/notify'
import { useDeleteReportExport, useReportExports } from '../hooks'
import type { ReportExport } from '../types'

function fileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`
}

/** "Recent reports": the PDFs I generated, with download (signed link) and delete. */
export function ExportHistory() {
  const [page, setPage] = useState(1)
  const exports = useReportExports(page)
  const remove = useDeleteReportExport()
  const [deleting, setDeleting] = useState<ReportExport | null>(null)

  return (
    <Card>
      <CardHeader title="Recent reports" />
      {exports.error && !exports.data ? (
        <ErrorState error={exports.error} onRetry={() => void exports.refetch()} />
      ) : !exports.data ? (
        <Skeleton className="h-32 w-full" />
      ) : exports.data.items.length === 0 ? (
        <EmptyState
          icon={<FileText />}
          title="No reports yet"
          description="Reports you submit are saved here as PDF files."
        />
      ) : (
        <>
          <ul className="divide-y divide-border" aria-busy={exports.isFetching}>
            {exports.data.items.map((report) => (
              <li key={report.id} className="flex items-center gap-3 py-3">
                <span
                  aria-hidden
                  className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg bg-danger-soft text-danger"
                >
                  <FileText className="size-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">
                    {report.type.label}
                    {report.subject && ` · ${report.subject.name}`}
                    {report.project && ` · ${report.project.name}`}
                  </p>
                  <p className="truncate text-xs text-muted">
                    {formatDate(report.period.from)} – {formatDate(report.period.to)} ·{' '}
                    {fileSize(report.size)}
                    {report.created_at && ` · ${formatRelative(report.created_at)}`}
                  </p>
                  {report.note && (
                    <p className="mt-0.5 truncate text-xs text-subtle">{report.note}</p>
                  )}
                </div>
                <Button asChild variant="secondary" size="sm">
                  <a
                    href={report.download_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Download ${report.file_name}`}
                  >
                    <Download /> PDF
                  </a>
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-8 text-muted hover:text-danger"
                  aria-label={`Delete ${report.file_name}`}
                  onClick={() => setDeleting(report)}
                >
                  <Trash2 className="size-4" />
                </Button>
              </li>
            ))}
          </ul>
          <Pagination meta={exports.data.pagination} itemLabel="reports" onPageChange={setPage} />
        </>
      )}

      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(open) => !open && setDeleting(null)}
        title="Delete report"
        description={
          deleting && `Delete “${deleting.file_name}”? The PDF can't be downloaded again.`
        }
        confirmLabel="Delete"
        destructive
        loading={remove.isPending}
        onConfirm={() =>
          deleting &&
          remove.mutate(deleting, {
            onSuccess: ({ message }) => {
              notify.success(message ?? 'Report deleted.')
              setDeleting(null)
            },
          })
        }
      />
    </Card>
  )
}
