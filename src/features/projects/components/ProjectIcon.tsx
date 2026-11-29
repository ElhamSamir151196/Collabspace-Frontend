import { FolderKanban } from 'lucide-react'
import { cn } from '@/lib/utils'
import { projectColor } from '../colors'

/** Small colored folder icon next to a project name (color fixed per project). */
export function ProjectIcon({ id, className }: { id: number; className?: string }) {
  const color = projectColor(id)
  return (
    <span
      aria-hidden
      className={cn('inline-flex rounded-md p-1 [&_svg]:size-3.5', className)}
      style={{ color, backgroundColor: `${color}1a` }}
    >
      <FolderKanban />
    </span>
  )
}
