import { CalendarDays, CheckCircle2, Gauge as GaugeIcon, Settings } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link, Navigate, Outlet, useParams } from 'react-router'
import { Avatar, Badge, Card, ErrorState, Skeleton, TabLinks } from '@/components/ui'
import { useCurrentUser } from '@/features/auth/hooks'
import { cn } from '@/lib/utils'
import type { ProfileContext } from '../context'
import { useProfile, useUserReport } from '../hooks'

const joined = new Intl.DateTimeFormat('en', { month: 'short', year: 'numeric' })

/**
 * /profile (me) and /users/:id (someone else, read-only).
 * Header (Figma "Profile"): photo, name, job title, join date and two numbers from the
 * user report; tabs below. Tab pages read the user with useProfileContext().
 */
export function ProfileLayout() {
  const params = useParams()
  const me = useCurrentUser()
  const otherId = params.id ? Number(params.id) : undefined

  // My own id under /users/:id → the full /profile page.
  if (otherId !== undefined && otherId === me?.id) return <Navigate to="/profile" replace />

  return <ProfileView userId={otherId} />
}

function ProfileView({ userId }: { userId: number | undefined }) {
  const isMe = userId === undefined
  const profile = useProfile(userId)
  const report = useUserReport(profile.data?.id)

  if (profile.error) {
    return (
      <Card>
        <ErrorState error={profile.error} onRetry={() => void profile.refetch()} />
      </Card>
    )
  }
  if (!profile.data) return <HeaderSkeleton />

  const user = profile.data
  const base = isMe ? '/profile' : `/users/${user.id}`
  const context: ProfileContext = { user, isMe, report: report.data }

  return (
    <>
      <header className="mb-6 flex flex-wrap items-start justify-between gap-6">
        <div className="flex items-center gap-4">
          <div className="relative">
            <Avatar name={user.name} src={user.avatar_url} size="xl" />
            {isMe && (
              <Link
                to="/profile/settings"
                className="absolute end-0 bottom-0 rounded-full bg-surface p-1 text-primary shadow-card hover:bg-primary-soft"
                aria-label="Edit profile"
              >
                <Settings className="size-3.5" />
              </Link>
            )}
          </div>
          <div>
            <h1 className="text-2xl font-semibold">{user.name}</h1>
            <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
              {user.job_title && <span>{user.job_title}</span>}
              {user.created_at && (
                <span className="flex items-center gap-1">
                  <CalendarDays className="size-4" aria-hidden />
                  Joined {joined.format(new Date(user.created_at))}
                </span>
              )}
              {user.role && <Badge tone="primary">{user.role.label}</Badge>}
            </p>
          </div>
        </div>

        {report.data && (
          <div className="grid w-full grid-cols-2 gap-3 sm:w-auto">
            <StatCard
              label="Completed Tasks"
              value={report.data.tasks.completed}
              icon={<CheckCircle2 />}
              tone="bg-primary-soft text-primary"
            />
            <StatCard
              label="Productivity"
              value={`${report.data.productivity_score}%`}
              icon={<GaugeIcon />}
              tone="bg-column-in-review text-secondary"
            />
          </div>
        )}
      </header>

      <TabLinks
        label="Profile sections"
        className="mb-6"
        tabs={[
          { to: base, label: 'Overview', end: true },
          { to: `${base}/tasks`, label: 'Tasks' },
          ...(isMe
            ? [
                { to: '/profile/files', label: 'Files' },
                { to: '/profile/settings', label: 'Settings' },
              ]
            : []),
        ]}
      />

      <Outlet context={context} />
    </>
  )
}

function StatCard({
  label,
  value,
  icon,
  tone,
}: {
  label: string
  value: ReactNode
  icon: ReactNode
  tone: string
}) {
  return (
    <Card className="flex min-w-40 items-center justify-between gap-4 p-3">
      <div>
        <p className="text-xs text-muted">{label}</p>
        <p className="mt-2 text-2xl font-semibold">{value}</p>
      </div>
      <span aria-hidden className={cn('rounded-full p-3 [&_svg]:size-5', tone)}>
        {icon}
      </span>
    </Card>
  )
}

function HeaderSkeleton() {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-4">
        <Skeleton className="size-20 rounded-full" />
        <div className="space-y-2">
          <Skeleton className="h-6 w-48" />
          <Skeleton className="h-4 w-32" />
        </div>
      </div>
      <Skeleton className="h-9 w-full max-w-sm" />
      <Skeleton className="h-48 w-full" />
    </div>
  )
}
