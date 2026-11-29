import { FolderKanban } from 'lucide-react'
import { Link } from 'react-router'
import { Card, CardHeader, EmptyState, Progress } from '@/components/ui'
import { projectColor } from '@/features/projects/colors'
import type { ActiveProject } from '../types'
import { ViewAllLink } from './ViewAllLink'

/** "Active Projects": in-progress projects, nearest deadline first, with task progress. */
export function ActiveProjectsCard({ projects }: { projects: ActiveProject[] }) {
  return (
    <Card>
      <CardHeader
        title="Active Projects"
        action={<ViewAllLink to="/projects" label="projects" />}
      />
      {projects.length === 0 ? (
        <EmptyState
          icon={<FolderKanban />}
          title="No active projects"
          description="Projects in progress will show up here."
        />
      ) : (
        <ul className="flex flex-col gap-3">
          {projects.map((project) => {
            const color = projectColor(project.id)
            return (
              <li key={project.id}>
                <Link
                  to={`/projects/${project.slug}`}
                  className="block rounded-lg border border-border p-3 transition-colors hover:bg-surface-muted/60"
                >
                  <div className="mb-2 flex items-center gap-2">
                    <span
                      aria-hidden
                      className="rounded-md p-1 [&_svg]:size-3.5"
                      style={{ color, backgroundColor: `${color}1a` }}
                    >
                      <FolderKanban />
                    </span>
                    <span className="truncate text-sm font-medium">{project.name}</span>
                    <span className="ms-auto text-xs text-muted">{project.progress}%</span>
                  </div>
                  <Progress
                    value={project.progress}
                    color={color}
                    label={`${project.name} progress`}
                  />
                  <p className="mt-1.5 text-[11px] text-muted">
                    Task: {project.tasks_completed} /{project.tasks_total}
                  </p>
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </Card>
  )
}
