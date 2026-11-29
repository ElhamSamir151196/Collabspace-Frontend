import type { ComponentProps, ReactNode } from 'react'
import { cn } from '@/lib/utils'

/** White rounded box used by every dashboard widget and panel. */
export function Card({ className, ...props }: ComponentProps<'section'>) {
  return (
    <section
      className={cn('rounded-card border border-border/60 bg-surface p-4 shadow-card', className)}
      {...props}
    />
  )
}

export interface CardHeaderProps {
  title: ReactNode
  /** Right side: "View All" link, filter selects, icon ... */
  action?: ReactNode
  className?: string
}

export function CardHeader({ title, action, className }: CardHeaderProps) {
  return (
    <header className={cn('mb-4 flex items-center justify-between gap-3', className)}>
      <h2 className="text-base font-semibold text-foreground">{title}</h2>
      {action && <div className="flex shrink-0 items-center gap-2">{action}</div>}
    </header>
  )
}
