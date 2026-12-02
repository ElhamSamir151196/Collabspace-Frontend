import { Plus } from 'lucide-react'
import { useState } from 'react'
import { PageHeader } from '@/app/layout/PageHeader'
import { Button } from '@/components/ui'
import { usePermission } from '@/features/auth/hooks'
import { useProject, useProjectChoices } from '@/features/projects/hooks'
import { useUrlParams, useUrlSearch } from '@/lib/url-state'
import { ProjectTaskBoard } from '../components/ProjectTaskBoard'
import { TaskDetailsModal } from '../components/TaskDetailsModal'
import { TaskFilters } from '../components/TaskFilters'
import { TaskFormModal } from '../components/TaskFormModal'
import { isTaskScope, scopeToFilters } from '../scope'
import type { TaskScope } from '../scope'
import type { TaskStatus } from '../types'

/**
 * Tasks (Figma "Tasks"): a Kanban board for one project, or every project at once.
 * Filters live in the URL: ?project=<slug>&scope=mine|all|team-<id>&search=…
 */
export function TasksPage() {
  const { params, set } = useUrlParams()
  const search = useUrlSearch()
  const slug = params.get('project') ?? ''
  const rawScope = params.get('scope')
  const scope: TaskScope = isTaskScope(rawScope) ? rawScope : 'mine'

  const projects = useProjectChoices()
  const project = useProject(slug, slug !== '')
  const canManageTasks = usePermission('tasks.manage')
  const canCreate = Boolean(slug) && canManageTasks && (project.data?.can.update ?? false)

  // The open task lives in the URL (?task=12), so notification links and shared links open it.
  const openTaskId = Number(params.get('task')) || null
  const setOpenTaskId = (id: number | null) =>
    set('task', id ? String(id) : undefined, { resetPage: false })
  const [newTaskStatus, setNewTaskStatus] = useState<TaskStatus | null>(null)

  const filters = { ...scopeToFilters(scope), search: search.value || undefined }

  return (
    <>
      <PageHeader
        title="Tasks"
        actions={
          canCreate && (
            <Button pill onClick={() => setNewTaskStatus('pending')}>
              Create Task <Plus />
            </Button>
          )
        }
      />

      <div className="mb-5">
        <TaskFilters
          search={search.text}
          onSearchChange={search.setText}
          scope={scope}
          // A team filter belongs to one project; reset it when the project changes.
          onScopeChange={(next) => set('scope', next === 'mine' ? undefined : next)}
          teams={slug ? (project.data?.teams ?? []) : []}
          project={{
            value: slug,
            options: (projects.data ?? []).map((item) => ({ value: item.slug, label: item.name })),
            onChange: (next) => {
              set('project', next || undefined)
              if (scope.startsWith('team-')) set('scope', undefined)
            },
          }}
        />
      </div>

      <ProjectTaskBoard
        projectSlug={slug || undefined}
        filters={filters}
        onOpenTask={(task) => setOpenTaskId(task.id)}
        onAddTask={canCreate ? setNewTaskStatus : undefined}
      />

      <TaskDetailsModal taskId={openTaskId} onClose={() => setOpenTaskId(null)} />
      {slug && (
        <TaskFormModal
          open={newTaskStatus !== null}
          onOpenChange={(open) => !open && setNewTaskStatus(null)}
          projectSlug={slug}
          initialStatus={newTaskStatus ?? undefined}
        />
      )}
    </>
  )
}
