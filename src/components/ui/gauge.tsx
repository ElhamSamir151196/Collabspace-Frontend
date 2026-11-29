import { cn } from '@/lib/utils'

export interface GaugeProps {
  /** 0–100 */
  value: number
  /** Text under the number, e.g. "Project Completed". */
  caption?: string
  /** Hide the number (the dashboard card shows it next to the gauge). */
  hideValue?: boolean
  size?: number
  label?: string
  className?: string
}

// Half circle from 180° (left) to 0° (right), drawn in a 100 x 56 box.
const CX = 50
const CY = 50
const R = 40

function pointAt(percent: number, radius = R) {
  const angle = Math.PI * (1 - percent / 100)
  return { x: CX + radius * Math.cos(angle), y: CY - radius * Math.sin(angle) }
}

/** Semi-circle meter with a needle ("Completion Rate", "Project Progress"). */
export function Gauge({
  value,
  caption,
  hideValue,
  size = 160,
  label = 'Progress',
  className,
}: GaugeProps) {
  const clamped = Math.min(100, Math.max(0, value))
  const start = pointAt(0)
  const end = pointAt(100)
  const current = pointAt(clamped)
  const needle = pointAt(clamped, R - 12)
  const track = `M ${start.x} ${start.y} A ${R} ${R} 0 0 1 ${end.x} ${end.y}`
  const filled = `M ${start.x} ${start.y} A ${R} ${R} 0 0 1 ${current.x} ${current.y}`

  return (
    <div
      role="meter"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(clamped)}
      aria-label={label}
      className={cn('flex flex-col items-center', className)}
      style={{ width: size }}
    >
      <svg viewBox="0 0 100 56" className="w-full" aria-hidden>
        <path
          d={track}
          fill="none"
          strokeWidth="8"
          strokeLinecap="round"
          className="stroke-surface-muted"
        />
        {clamped > 0 && (
          <path
            d={filled}
            fill="none"
            strokeWidth="8"
            strokeLinecap="round"
            className="stroke-secondary"
          />
        )}
        <line
          x1={CX}
          y1={CY}
          x2={needle.x}
          y2={needle.y}
          strokeWidth="3"
          strokeLinecap="round"
          className="stroke-secondary"
        />
        <circle cx={CX} cy={CY} r="4" className="fill-surface stroke-secondary" strokeWidth="2" />
      </svg>
      {!hideValue && <p className="mt-1 text-lg font-semibold">{Math.round(clamped)}%</p>}
      {caption && <p className="text-xs text-muted">{caption}</p>}
    </div>
  )
}
