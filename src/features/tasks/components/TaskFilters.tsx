import { Search } from 'lucide-react'
import { Input, Select } from '@/components/ui'
import type { SelectOption } from '@/components/ui'
import type { ProjectTeamRef } from '@/features/projects/types'
import type { TaskScope } from '../scope'

export interface TaskFiltersProps {
  search: string
  onSearchChange: (value: string) => void
  scope: TaskScope
  onScopeChange: (scope: TaskScope) => void
  /** Teams of the selected project (adds "<Team> Tasks" options). */
  teams?: ProjectTeamRef[]
  /** Project picker (Tasks page only). */
  project?: { value: string; options: SelectOption[]; onChange: (slug: string) => void }
}

/** The filter row above the board: search, project, and whose tasks. */
export function TaskFilters({
  search,
  onSearchChange,
  scope,
  onScopeChange,
  teams = [],
  project,
}: TaskFiltersProps) {
  const scopeOptions: SelectOption[] = [
    { value: 'mine', label: 'My Tasks' },
    ...teams.map((team) => ({ value: `team-${team.id}`, label: `${team.name} Tasks` })),
    { value: 'all', label: 'All Tasks' },
  ]

  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="w-full sm:w-64">
        <Input
          type="search"
          aria-label="Search tasks"
          placeholder="Search"
          leadingIcon={<Search />}
          value={search}
          onChange={(event) => onSearchChange(event.target.value)}
          className="rounded-full bg-surface-muted"
        />
      </div>
      {project && (
        <Select
          variant="pill"
          aria-label="Project"
          placeholder="All Projects"
          options={project.options}
          value={project.value}
          onChange={(event) => project.onChange(event.target.value)}
        />
      )}
      <Select
        variant="pill"
        aria-label="Whose tasks"
        options={scopeOptions}
        value={scope}
        onChange={(event) => onScopeChange(event.target.value as TaskScope)}
      />
    </div>
  )
}
