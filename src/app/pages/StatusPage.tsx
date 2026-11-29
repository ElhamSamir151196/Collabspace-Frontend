import { useHealth } from '@/features/health/hooks'
import { env } from '@/lib/env'
import { cn } from '@/lib/utils'

/**
 * Developer page (/dev/status): proves the app reaches the API
 * (env, Axios instance, CORS, envelope unwrapping, TanStack Query).
 * Kept for checking the connection on a new machine or server.
 */
export function StatusPage() {
  const { data, error, isPending, refetch, isFetching } = useHealth()

  return (
    <div className="flex items-center justify-center py-10">
      <section className="w-full max-w-md rounded-card bg-surface p-6 shadow-card">
        <h1 className="text-xl font-semibold">Collabspace</h1>
        <p className="mt-1 text-sm text-muted">Frontend foundation — API connection check</p>

        <dl className="mt-6 space-y-3 text-sm">
          <div className="flex justify-between gap-4">
            <dt className="text-muted">API URL</dt>
            <dd className="truncate font-medium">{env.VITE_API_URL}</dd>
          </div>

          <div className="flex justify-between gap-4">
            <dt className="text-muted">Status</dt>
            <dd
              className={cn(
                'font-medium',
                isPending && 'text-muted',
                data && 'text-success',
                error && 'text-danger',
              )}
            >
              {isPending ? 'Checking…' : data ? `OK (${data.version})` : 'Unreachable'}
            </dd>
          </div>

          {data &&
            Object.entries(data.checks).map(([name, state]) => (
              <div key={name} className="flex justify-between gap-4">
                <dt className="text-muted capitalize">{name}</dt>
                <dd className={state === 'up' ? 'text-success' : 'text-danger'}>{state}</dd>
              </div>
            ))}

          {error && <p className="rounded-lg bg-danger-soft p-3 text-danger">{error.message}</p>}
        </dl>

        <button
          type="button"
          onClick={() => void refetch()}
          disabled={isFetching}
          className="mt-6 w-full rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary-hover disabled:opacity-60"
        >
          {isFetching ? 'Checking…' : 'Check again'}
        </button>
      </section>
    </div>
  )
}
