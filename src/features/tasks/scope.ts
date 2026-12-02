/** "My Tasks" / "<Team> Tasks" / "All Tasks" — as in the Figma dropdown. */
export type TaskScope = 'mine' | 'all' | `team-${number}`

export function isTaskScope(value: string | null): value is TaskScope {
  return value === 'mine' || value === 'all' || /^team-\d+$/.test(value ?? '')
}

/** The board / list filters for a scope. */
export function scopeToFilters(scope: TaskScope): { mine?: boolean; team_id?: number } {
  if (scope === 'mine') return { mine: true }
  if (scope.startsWith('team-')) return { team_id: Number(scope.slice(5)) }
  return {}
}
