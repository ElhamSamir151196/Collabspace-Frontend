import { Plus } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui'
import { usePermission } from '@/features/auth/hooks'
import { ProjectTaskBoard } from '@/features/tasks/components/ProjectTaskBoard'
import { TaskDetailsModal } from '@/features/tasks/components/TaskDetailsModal'
import { TaskFilters } from '@/features/tasks/components/TaskFilters'
import { TaskFormModal } from '@/features/tasks/components/TaskFormModal'
import { isTaskScope, scopeToFilters } from '@/features/tasks/scope'
import type { TaskScope } from '@/features/tasks/scope'
import type { TaskStatus } from '@/features/tasks/types'
import { useUrlParams, useUrlSearch } from '@/lib/url-state'
import { useProjectContext } from '../context'

/** Project › Tasks tab: this project's Kanban board (everyone's tasks by default). */
export function ProjectTasksPage() {
  const { project } = useProjectContext()
  const { params, set } = useUrlParams()
  const search = useUrlSearch()
  const rawScope = params.get('scope')
  const scope: TaskScope = isTaskScope(rawScope) ? rawScope : 'all'

  const canCreate = usePermission('tasks.manage') && project.can.update
  // The open task lives in the URL (?task=12), so notification links and shared links open it.
  const openTaskId = Number(params.get('task')) || null
  const setOpenTaskId = (id: number | null) =>
    set('task', id ? String(id) : undefined, { resetPage: false })
  const [newTaskStatus, setNewTaskStatus] = useState<TaskStatus | null>(null)

  return (
    <>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <TaskFilters
          search={search.text}
          onSearchChange={search.setText}
          scope={scope}
          onScopeChange={(next) => set('scope', next === 'all' ? undefined : next)}
          teams={project.teams ?? []}
        />
        {canCreate && (
          <Button pill onClick={() => setNewTaskStatus('pending')}>
            Create Task <Plus />
          </Button>
        )}
      </div>

      <ProjectTaskBoard
        projectSlug={project.slug}
        filters={{ ...scopeToFilters(scope), search: search.value || undefined }}
        onOpenTask={(task) => setOpenTaskId(task.id)}
        onAddTask={canCreate ? setNewTaskStatus : undefined}
      />

      <TaskDetailsModal taskId={openTaskId} onClose={() => setOpenTaskId(null)} />
      <TaskFormModal
        open={newTaskStatus !== null}
        onOpenChange={(open) => !open && setNewTaskStatus(null)}
        projectSlug={project.slug}
        initialStatus={newTaskStatus ?? undefined}
      />
    </>
  )
}
