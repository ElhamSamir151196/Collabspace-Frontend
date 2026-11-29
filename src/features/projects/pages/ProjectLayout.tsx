import { MoreVertical, Pencil, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Outlet, useNavigate, useParams } from 'react-router'
import { PageHeader } from '@/app/layout/PageHeader'
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  DropdownMenu,
  DropdownMenuItem,
  DropdownMenuSeparator,
  ErrorState,
  Progress,
  Skeleton,
  TabLinks,
} from '@/components/ui'
import { daysFromToday, formatDate } from '@/lib/format'
import { notify } from '@/lib/notify'
import { ProjectFormModal } from '../components/ProjectFormModal'
import type { ProjectContext } from '../context'
import { useDeleteProject, useProject } from '../hooks'
import type { Project } from '../types'

/**
 * /projects/:slug — header (name, progress, due date, actions) + tabs.
 * Tab pages read the project with useProjectContext().
 */
export function ProjectLayout() {
  const { slug = '' } = useParams()
  const project = useProject(slug)

  if (project.error) {
    return (
      <Card>
        <ErrorState error={project.error} onRetry={() => void project.refetch()} />
      </Card>
    )
  }
  if (!project.data) return <ProjectHeaderSkeleton />

  return <LoadedProject project={project.data} />
}

function LoadedProject({ project }: { project: Project }) {
  const navigate = useNavigate()
  const [editing, setEditing] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const remove = useDeleteProject(project)
  const base = `/projects/${project.slug}`

  const confirmDelete = () =>
    remove.mutate(undefined, {
      onSuccess: ({ message }) => {
        notify.success(message ?? 'Project deleted.')
        navigate('/projects', { replace: true })
      },
      onSettled: () => setDeleting(false),
    })

  const context: ProjectContext = { project }

  return (
    <>
      <div className="mb-2 flex flex-wrap items-start justify-between gap-4">
        <PageHeader
          title={project.name}
          breadcrumbs={[{ label: 'Projects', to: '/projects' }, { label: project.name }]}
          meta={
            <Badge tone={project.progress === 100 ? 'success' : 'primary'}>
              {project.progress ?? 0}% Completed
            </Badge>
          }
          actions={
            (project.can.update || project.can.delete) && (
              <DropdownMenu
                trigger={
                  <Button variant="ghost" size="icon" aria-label="Project actions">
                    <MoreVertical />
                  </Button>
                }
              >
                {project.can.update && (
                  <DropdownMenuItem icon={<Pencil />} onSelect={() => setEditing(true)}>
                    Edit project
                  </DropdownMenuItem>
                )}
                {project.can.update && project.can.delete && <DropdownMenuSeparator />}
                {project.can.delete && (
                  <DropdownMenuItem
                    icon={<Trash2 />}
                    destructive
                    onSelect={() => setDeleting(true)}
                  >
                    Delete project
                  </DropdownMenuItem>
                )}
              </DropdownMenu>
            )
          }
        />
        <DueDateCard project={project} />
      </div>

      <TabLinks
        label="Project sections"
        className="mb-6"
        tabs={[
          { to: base, label: 'Overview', end: true },
          { to: `${base}/tasks`, label: 'Tasks' },
          { to: `${base}/teams`, label: 'Teams' },
          { to: `${base}/files`, label: 'Files' },
          { to: `${base}/members`, label: 'Members' },
        ]}
      />

      <Outlet context={context} />

      <ProjectFormModal
        open={editing}
        onOpenChange={setEditing}
        project={project}
        // The slug never changes, so the page stays where it is.
      />
      <ConfirmDialog
        open={deleting}
        onOpenChange={setDeleting}
        title="Delete project?"
        description={
          <>
            <strong className="text-foreground">{project.name}</strong> and its tasks, files and
            chat channels will be deleted. This can't be undone.
          </>
        }
        confirmLabel="Delete project"
        destructive
        loading={remove.isPending}
        onConfirm={confirmDelete}
      />
    </>
  )
}

/** "DuE Date" card: how much of the time between start and deadline has passed. */
function DueDateCard({ project }: { project: Project }) {
  const total = daysFromToday(project.deadline) - daysFromToday(project.start_date)
  const elapsed = -daysFromToday(project.start_date)
  const share = total > 0 ? (elapsed / total) * 100 : 100
  const daysLeft = daysFromToday(project.deadline)

  return (
    <Card className="w-full max-w-xs p-3">
      <div className="mb-2 flex items-center justify-between text-xs">
        <span className="font-medium">Due Date</span>
        <span className={project.is_overdue ? 'font-medium text-danger' : 'text-muted'}>
          {project.status.value === 'completed'
            ? 'Completed'
            : daysLeft < 0
              ? `${-daysLeft} days overdue`
              : daysLeft === 0
                ? 'Due today'
                : `${daysLeft} days left`}
        </span>
      </div>
      <Progress
        value={share}
        tone={project.is_overdue ? 'danger' : 'primary'}
        label="Time elapsed until the deadline"
      />
      <div className="mt-2 flex justify-between text-[11px] text-muted">
        <span>Start Date: {formatDate(project.start_date)}</span>
        <span>Deadline: {formatDate(project.deadline)}</span>
      </div>
    </Card>
  )
}

function ProjectHeaderSkeleton() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-3 w-32" />
      <Skeleton className="h-8 w-56" />
      <Skeleton className="h-9 w-full max-w-md" />
      <div className="grid gap-4 lg:grid-cols-3">
        <Skeleton className="h-64 lg:col-span-2" />
        <Skeleton className="h-64" />
      </div>
    </div>
  )
}
