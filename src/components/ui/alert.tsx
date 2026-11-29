import { AlertCircle, CheckCircle2, Info, TriangleAlert } from 'lucide-react'
import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

const TONES = {
  info: { classes: 'bg-info-soft text-info', icon: Info },
  success: { classes: 'bg-success-soft text-success', icon: CheckCircle2 },
  warning: { classes: 'bg-warning-soft text-secondary', icon: TriangleAlert },
  danger: { classes: 'bg-danger-soft text-danger', icon: AlertCircle },
} as const

export interface AlertProps {
  tone?: keyof typeof TONES
  title?: ReactNode
  children?: ReactNode
  className?: string
}

/** Inline message inside a page or form (e.g. "These credentials do not match our records."). */
export function Alert({ tone = 'info', title, children, className }: AlertProps) {
  const { classes, icon: Icon } = TONES[tone]

  return (
    <div
      role={tone === 'danger' ? 'alert' : 'status'}
      className={cn('flex gap-2 rounded-lg px-3 py-2.5 text-sm', classes, className)}
    >
      <Icon className="mt-0.5 size-4 shrink-0" aria-hidden />
      <div className="min-w-0">
        {title && <p className="font-medium">{title}</p>}
        {children && <div className={cn(title && 'mt-0.5', 'text-foreground/80')}>{children}</div>}
      </div>
    </div>
  )
}
