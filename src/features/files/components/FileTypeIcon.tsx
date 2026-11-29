import {
  File,
  FileArchive,
  FileCode2,
  FileImage,
  FileSpreadsheet,
  FileText,
  Palette,
  Presentation,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { FileType } from '@/types/models'

const ICONS: Record<FileType, { icon: LucideIcon; className: string }> = {
  document: { icon: FileText, className: 'bg-danger-soft text-danger' },
  image: { icon: FileImage, className: 'bg-primary-soft text-primary' },
  spreadsheet: { icon: FileSpreadsheet, className: 'bg-success-soft text-success' },
  presentation: { icon: Presentation, className: 'bg-warning-soft text-warning' },
  design: { icon: Palette, className: 'bg-column-in-review text-secondary' },
  code: { icon: FileCode2, className: 'bg-surface-muted text-secondary' },
  archive: { icon: FileArchive, className: 'bg-surface-muted text-muted' },
  other: { icon: File, className: 'bg-surface-muted text-muted' },
}

/** Icon for a file, by the type the API detected from its extension. */
export function FileTypeIcon({ type, className }: { type: FileType; className?: string }) {
  const { icon: Icon, className: tone } = ICONS[type]
  return (
    <span aria-hidden className={cn('rounded-lg p-2 [&_svg]:size-4', tone, className)}>
      <Icon />
    </span>
  )
}
