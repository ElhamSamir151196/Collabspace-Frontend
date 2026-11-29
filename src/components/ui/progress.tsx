import { cn } from '@/lib/utils'

const TONES = {
  primary: 'bg-primary',
  success: 'bg-success',
  warning: 'bg-warning',
  danger: 'bg-danger',
} as const

export interface ProgressProps {
  /** 0–100; values outside are clamped. */
  value: number
  tone?: keyof typeof TONES
  /** Any CSS color, for per-project colors (Active Projects card). */
  color?: string
  size?: 'sm' | 'md'
  /** Accessible name, e.g. "Task progress". */
  label?: string
  className?: string
}

export function Progress({
  value,
  tone = 'primary',
  color,
  size = 'sm',
  label,
  className,
}: ProgressProps) {
  const clamped = Math.min(100, Math.max(0, Math.round(value)))

  return (
    <div
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={clamped}
      aria-label={label}
      className={cn(
        'w-full overflow-hidden rounded-full bg-surface-muted',
        size === 'sm' ? 'h-1.5' : 'h-2.5',
        className,
      )}
    >
      <div
        className={cn('h-full rounded-full transition-[width] duration-500', !color && TONES[tone])}
        style={{ width: `${clamped}%`, backgroundColor: color }}
      />
    </div>
  )
}
