import { AlertTriangle, Inbox, Loader2, Lock, SearchX } from 'lucide-react'
import type { ComponentProps, ReactNode } from 'react'
import type { ApiError } from '@/lib/api/errors'
import { cn } from '@/lib/utils'
import { Button } from './button'

/** Grey placeholder block shown while data loads; size it with classes (`h-4 w-32`). */
export function Skeleton({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      aria-hidden
      className={cn('animate-pulse rounded-md bg-surface-muted', className)}
      {...props}
    />
  )
}

export function Spinner({ className, label = 'Loading' }: { className?: string; label?: string }) {
  return (
    <span role="status" className={cn('inline-flex items-center text-muted', className)}>
      <Loader2 className="size-5 animate-spin" aria-hidden />
      <span className="sr-only">{label}</span>
    </span>
  )
}

/** Centered spinner for a whole page / panel. */
export function PageLoader({ label }: { label?: string }) {
  return (
    <div className="flex min-h-60 items-center justify-center">
      <Spinner label={label} />
    </div>
  )
}

export interface EmptyStateProps {
  title: string
  description?: ReactNode
  icon?: ReactNode
  /** e.g. a "Create project" button. */
  action?: ReactNode
  className?: string
}

/** Shown when a list or widget has nothing to display. */
export function EmptyState({ title, description, icon, action, className }: EmptyStateProps) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center gap-2 px-4 py-10 text-center',
        className,
      )}
    >
      <span className="mb-1 rounded-full bg-surface-muted p-3 text-muted [&_svg]:size-6">
        {icon ?? <Inbox />}
      </span>
      <p className="font-medium">{title}</p>
      {description && <p className="max-w-sm text-sm text-muted">{description}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  )
}

export interface ErrorStateProps {
  /** The query error; picks the right wording for 403 / 404 / offline. */
  error?: ApiError | null
  title?: string
  /** Shows a "Try again" button. */
  onRetry?: () => void
  className?: string
}

/** Shown when loading data fails. */
export function ErrorState({ error, title, onRetry, className }: ErrorStateProps) {
  const notFound = error?.isNotFound
  const forbidden = error?.isForbidden

  const icon = notFound ? <SearchX /> : forbidden ? <Lock /> : <AlertTriangle />
  const heading =
    title ??
    (notFound
      ? 'Not found'
      : forbidden
        ? "You don't have access"
        : error?.isNetworkError
          ? "Can't reach the server"
          : 'Something went wrong')

  return (
    <div
      role="alert"
      className={cn(
        'flex flex-col items-center justify-center gap-2 px-4 py-10 text-center',
        className,
      )}
    >
      <span
        className={cn(
          'mb-1 rounded-full p-3 [&_svg]:size-6',
          notFound || forbidden ? 'bg-surface-muted text-muted' : 'bg-danger-soft text-danger',
        )}
      >
        {icon}
      </span>
      <p className="font-medium">{heading}</p>
      {error?.message && <p className="max-w-sm text-sm text-muted">{error.message}</p>}
      {error?.requestId && <p className="text-xs text-subtle">Reference: {error.requestId}</p>}
      {onRetry && !notFound && !forbidden && (
        <Button variant="secondary" size="sm" className="mt-2" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  )
}
