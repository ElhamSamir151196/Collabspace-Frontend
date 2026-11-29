import { useOutletContext } from 'react-router'
import type { Project } from './types'

export interface ProjectContext {
  project: Project
}

/** The project loaded by ProjectLayout, for its tab pages. */
export function useProjectContext(): ProjectContext {
  return useOutletContext<ProjectContext>()
}
