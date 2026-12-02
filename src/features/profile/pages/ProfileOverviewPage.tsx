import { BriefcaseBusiness, CircleDot, Clock, Mail, Phone, ShieldCheck } from 'lucide-react'
import type { ReactNode } from 'react'
import { Card, CardHeader, Progress } from '@/components/ui'
import { formatMonthShort, formatRelative } from '@/lib/format'
import { useProfileContext } from '../context'

/**
 * Overview tab: contact and work details, and the user report (this month and the
 * 5 before). The Figma's "About" text and "Recent Activities" have no API (see the plan).
 */
export function ProfileOverviewPage() {
  const { user, report } = useProfileContext()

  return (
    <div className="grid items-start gap-4 lg:grid-cols-3">
      <Card>
        <CardHeader title="Details" />
        <dl className="flex flex-col gap-3 text-sm">
          <Detail icon={<Mail />} label="Email">
            <a href={`mailto:${user.email}`} className="hover:text-primary hover:underline">
              {user.email}
            </a>
          </Detail>
          <Detail icon={<Phone />} label="Phone">
            {user.phone ?? '—'}
          </Detail>
          <Detail icon={<BriefcaseBusiness />} label="Experience">
            {user.years_of_experience !== null
              ? `${user.years_of_experience} year${user.years_of_experience === 1 ? '' : 's'}`
              : '—'}
          </Detail>
          <Detail icon={<CircleDot />} label="Availability">
            {user.availability_status?.label ?? '—'}
          </Detail>
          <Detail icon={<ShieldCheck />} label="Role">
            {user.role?.label ?? '—'}
          </Detail>
          <Detail icon={<Clock />} label="Last seen">
            {user.last_seen_at ? formatRelative(user.last_seen_at) : '—'}
          </Detail>
        </dl>
      </Card>

      {report ? (
        <>
          <Card>
            <CardHeader title="Work summary" />
            <ul className="flex flex-col gap-4 text-sm">
              <Rate label="Task completion" value={report.tasks.completion_rate} />
              <Rate label="On time" value={report.tasks.on_time_rate} tone="success" />
              <Rate
                label="Meeting attendance"
                value={report.meetings.attendance_rate}
                tone="warning"
              />
            </ul>
            <dl className="mt-5 grid grid-cols-3 gap-3 text-center">
              <Stat label="Assigned" value={report.tasks.assigned} />
              <Stat label="Open" value={report.tasks.open} />
              <Stat
                label="Overdue"
                value={report.tasks.overdue}
                danger={report.tasks.overdue > 0}
              />
            </dl>
          </Card>

          <Card>
            <CardHeader title="Completed per month" />
            <ul className="flex flex-col gap-2">
              {report.completed_per_month.map((point) => {
                const max = Math.max(1, ...report.completed_per_month.map((p) => p.completed))
                return (
                  <li key={point.month} className="flex items-center gap-3 text-xs">
                    <span className="w-8 text-muted">{formatMonthShort(point.month)}</span>
                    <Progress
                      value={(point.completed / max) * 100}
                      label={`${formatMonthShort(point.month)}: ${point.completed} completed`}
                    />
                    <span className="w-5 text-end font-medium">{point.completed}</span>
                  </li>
                )
              })}
            </ul>
            <p className="mt-4 text-xs text-muted">
              {report.files_uploaded} file{report.files_uploaded === 1 ? '' : 's'} uploaded in this
              period.
            </p>
          </Card>
        </>
      ) : null}
    </div>
  )
}

function Detail({
  icon,
  label,
  children,
}: {
  icon: ReactNode
  label: string
  children: ReactNode
}) {
  return (
    <div className="flex items-start gap-3">
      <span aria-hidden className="mt-0.5 text-muted [&_svg]:size-4">
        {icon}
      </span>
      <div className="min-w-0">
        <dt className="text-[11px] text-muted">{label}</dt>
        <dd className="truncate">{children}</dd>
      </div>
    </div>
  )
}

function Rate({
  label,
  value,
  tone = 'primary',
}: {
  label: string
  value: number
  tone?: 'primary' | 'success' | 'warning'
}) {
  return (
    <li>
      <div className="mb-1 flex justify-between text-xs">
        <span>{label}</span>
        <span className="font-medium">{value}%</span>
      </div>
      <Progress value={value} tone={tone} label={label} />
    </li>
  )
}

function Stat({ label, value, danger }: { label: string; value: number; danger?: boolean }) {
  return (
    <div className="rounded-lg bg-surface-muted p-2">
      <dd className={danger ? 'text-lg font-semibold text-danger' : 'text-lg font-semibold'}>
        {value}
      </dd>
      <dt className="text-[11px] text-muted">{label}</dt>
    </div>
  )
}
