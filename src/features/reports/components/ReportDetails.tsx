import { FolderKanban, ListChecks, Users } from 'lucide-react'
import { Link } from 'react-router'
import {
  Avatar,
  Card,
  EmptyState,
  ErrorState,
  Progress,
  Skeleton,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/ui'
import { PriorityText, ProjectStatusBadge } from '@/features/projects/components/ProjectBadges'
import { formatDate } from '@/lib/format'
import { cn } from '@/lib/utils'
import type { Priority } from '@/types/models'
import { useProjectsReport, useTasksReport, useTeamsReport } from '../hooks'
import type { ReportFilters } from '../types'

/**
 * Projects / Tasks / Teams reports in tabs. Each tab's request starts only when the tab
 * is opened (Radix unmounts inactive tab content).
 */
export function ReportDetails({ filters }: { filters: ReportFilters }) {
  return (
    <Card>
      <Tabs defaultValue="projects">
        <TabsList aria-label="Report details">
          <TabsTrigger value="projects">Projects</TabsTrigger>
          <TabsTrigger value="tasks">Tasks</TabsTrigger>
          <TabsTrigger value="teams">Teams</TabsTrigger>
        </TabsList>
        <TabsContent value="projects" className="pt-4">
          <ProjectsTab filters={filters} />
        </TabsContent>
        <TabsContent value="tasks" className="pt-4">
          <TasksTab filters={filters} />
        </TabsContent>
        <TabsContent value="teams" className="pt-4">
          <TeamsTab filters={filters} />
        </TabsContent>
      </Tabs>
    </Card>
  )
}

/** Small numbers above each table. */
function Numbers({ items }: { items: { label: string; value: string | number; tone?: string }[] }) {
  return (
    <dl className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
      {items.map((item) => (
        <div key={item.label} className="rounded-lg bg-surface-muted px-3 py-2">
          <dt className="text-[11px] text-muted">{item.label}</dt>
          <dd className={cn('text-lg font-semibold', item.tone)}>{item.value}</dd>
        </div>
      ))}
    </dl>
  )
}

function Loading() {
  return <Skeleton className="h-48 w-full" />
}

// ---------------------------------------------------------------------------

function ProjectsTab({ filters }: { filters: ReportFilters }) {
  const report = useProjectsReport(filters)
  if (report.error && !report.data) {
    return <ErrorState error={report.error} onRetry={() => void report.refetch()} />
  }
  if (!report.data) return <Loading />
  const { summary, projects } = report.data

  return (
    <div aria-busy={report.isFetching}>
      <Numbers
        items={[
          { label: 'Projects', value: summary.total },
          { label: 'Active', value: summary.active },
          { label: 'Pending', value: summary.pending },
          { label: 'On hold', value: summary.on_hold },
          { label: 'Completed', value: summary.completed },
          { label: 'Cancelled', value: summary.cancelled },
          { label: 'Delayed', value: summary.delayed, tone: summary.delayed ? 'text-danger' : '' },
          { label: 'Completion', value: `${summary.completion_rate} %` },
        ]}
      />
      {projects.length === 0 ? (
        <EmptyState icon={<FolderKanban />} title="No projects in this report" />
      ) : (
        <Table>
          <TableHead>
            <tr>
              <TableHeaderCell>Project</TableHeaderCell>
              <TableHeaderCell>Manager</TableHeaderCell>
              <TableHeaderCell>Status</TableHeaderCell>
              <TableHeaderCell>Priority</TableHeaderCell>
              <TableHeaderCell>Deadline</TableHeaderCell>
              <TableHeaderCell className="w-40">Progress</TableHeaderCell>
              <TableHeaderCell className="text-end">Tasks done</TableHeaderCell>
              <TableHeaderCell className="text-end">Overdue</TableHeaderCell>
            </tr>
          </TableHead>
          <TableBody>
            {projects.map((project) => (
              <TableRow key={project.id}>
                <TableCell>
                  <Link to={`/projects/${project.slug}`} className="font-medium hover:text-primary">
                    {project.name}
                  </Link>
                </TableCell>
                <TableCell className="text-muted">
                  {project.manager ? (
                    <span className="flex items-center gap-2">
                      <Avatar
                        name={project.manager.name}
                        src={project.manager.avatar_url}
                        size="xs"
                      />
                      {project.manager.name}
                    </span>
                  ) : (
                    '—'
                  )}
                </TableCell>
                <TableCell>
                  <ProjectStatusBadge status={project.status} />
                </TableCell>
                <TableCell>
                  <PriorityText priority={project.priority} />
                </TableCell>
                <TableCell className={project.is_overdue ? 'text-danger' : 'text-muted'}>
                  {formatDate(project.deadline)}
                  {project.is_overdue && <span className="sr-only"> (overdue)</span>}
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-2">
                    <Progress value={project.progress} label={`${project.name} progress`} />
                    <span className="w-9 text-end text-xs text-muted">{project.progress}%</span>
                  </div>
                </TableCell>
                <TableCell className="text-end">
                  {project.tasks_completed}/{project.tasks_total}
                </TableCell>
                <TableCell className={cn('text-end', project.tasks_overdue > 0 && 'text-danger')}>
                  {project.tasks_overdue}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </div>
  )
}

// ---------------------------------------------------------------------------

const PRIORITY_LABELS: Record<Priority, string> = {
  low: 'Low',
  medium: 'Medium',
  high: 'High',
  critical: 'Critical',
}

const STATUS_TONE = {
  pending: 'warning',
  in_progress: 'primary',
  in_review: 'primary',
  completed: 'success',
} as const

function TasksTab({ filters }: { filters: ReportFilters }) {
  const report = useTasksReport(filters)
  if (report.error && !report.data) {
    return <ErrorState error={report.error} onRetry={() => void report.refetch()} />
  }
  if (!report.data) return <Loading />
  const { summary, by_status, by_priority } = report.data
  const total = Math.max(summary.total, 1)

  return (
    <div aria-busy={report.isFetching}>
      <Numbers
        items={[
          { label: 'Tasks', value: summary.total },
          { label: 'Completed', value: summary.completed },
          { label: 'To-do', value: summary.pending },
          { label: 'Overdue', value: summary.overdue, tone: summary.overdue ? 'text-danger' : '' },
          { label: 'Completion', value: `${summary.completion_rate} %` },
          { label: 'Done in period', value: summary.completed_in_period },
          { label: 'On time', value: `${summary.on_time_rate} %` },
          {
            label: 'Avg. days to finish',
            value: summary.average_days_to_complete ?? '—',
          },
        ]}
      />
      {summary.total === 0 ? (
        <EmptyState icon={<ListChecks />} title="No tasks in this report" />
      ) : (
        <div className="grid gap-6 md:grid-cols-2">
          <section>
            <h3 className="mb-3 text-sm font-semibold">By status</h3>
            <ul className="space-y-3">
              {by_status.map((row) => (
                <li key={row.status.value}>
                  <div className="mb-1 flex justify-between text-xs">
                    <span>{row.status.label}</span>
                    <span className="text-muted">{row.count}</span>
                  </div>
                  <Progress
                    value={(row.count / total) * 100}
                    tone={STATUS_TONE[row.status.value]}
                    label={`${row.status.label}: ${row.count} tasks`}
                  />
                </li>
              ))}
            </ul>
          </section>
          <section>
            <h3 className="mb-3 text-sm font-semibold">By priority</h3>
            <ul className="space-y-3">
              {by_priority.map((row) => (
                <li key={row.priority}>
                  <div className="mb-1 flex justify-between text-xs">
                    <span>{PRIORITY_LABELS[row.priority]}</span>
                    <span className="text-muted">{row.count}</span>
                  </div>
                  <Progress
                    value={(row.count / total) * 100}
                    tone={
                      row.priority === 'critical' || row.priority === 'high' ? 'danger' : 'primary'
                    }
                    label={`${PRIORITY_LABELS[row.priority]}: ${row.count} tasks`}
                  />
                </li>
              ))}
            </ul>
          </section>
        </div>
      )}
    </div>
  )
}

// ---------------------------------------------------------------------------

function TeamsTab({ filters }: { filters: ReportFilters }) {
  const report = useTeamsReport(filters)
  if (report.error && !report.data) {
    return <ErrorState error={report.error} onRetry={() => void report.refetch()} />
  }
  if (!report.data) return <Loading />

  return report.data.length === 0 ? (
    <EmptyState icon={<Users />} title="No teams in this report" />
  ) : (
    <div aria-busy={report.isFetching}>
      <Table>
        <TableHead>
          <tr>
            <TableHeaderCell>Team</TableHeaderCell>
            <TableHeaderCell className="text-end">Members</TableHeaderCell>
            <TableHeaderCell className="text-end">Active projects</TableHeaderCell>
            <TableHeaderCell className="text-end">Assigned</TableHeaderCell>
            <TableHeaderCell className="text-end">Completed</TableHeaderCell>
            <TableHeaderCell className="text-end">Open</TableHeaderCell>
            <TableHeaderCell className="text-end">Overdue</TableHeaderCell>
            <TableHeaderCell className="w-40">Completion</TableHeaderCell>
            <TableHeaderCell className="text-end">Open / member</TableHeaderCell>
          </tr>
        </TableHead>
        <TableBody>
          {report.data.map((team) => (
            <TableRow key={team.id}>
              <TableCell>
                <span className="flex items-center gap-2 font-medium">
                  <span
                    aria-hidden
                    className="size-2.5 rounded-full bg-primary ring-1 ring-border"
                    style={team.color ? { backgroundColor: team.color } : undefined}
                  />
                  {team.name}
                </span>
              </TableCell>
              <TableCell className="text-end">{team.members_count}</TableCell>
              <TableCell className="text-end">{team.active_projects}</TableCell>
              <TableCell className="text-end">{team.assigned}</TableCell>
              <TableCell className="text-end">{team.completed}</TableCell>
              <TableCell className="text-end">{team.open}</TableCell>
              <TableCell className={cn('text-end', team.overdue > 0 && 'text-danger')}>
                {team.overdue}
              </TableCell>
              <TableCell>
                <div className="flex items-center gap-2">
                  <Progress
                    value={team.completion_rate}
                    tone="success"
                    label={`${team.name} completion`}
                  />
                  <span className="w-9 text-end text-xs text-muted">{team.completion_rate}%</span>
                </div>
              </TableCell>
              <TableCell className="text-end">{team.open_tasks_per_member}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}
