import { useId } from 'react'
import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'
import { FieldContext } from './field-context'

export interface FieldProps {
  label?: ReactNode
  /** Validation message; marks the control as invalid. */
  error?: string
  /** Helper text under the control. */
  hint?: ReactNode
  required?: boolean
  /** Visually hide the label but keep it for screen readers (e.g. search boxes). */
  hideLabel?: boolean
  className?: string
  children: ReactNode
}

/**
 * Label + control + hint/error, wired together for accessibility:
 * the label points at the control, and the hint / error are announced with it.
 */
export function Field({
  label,
  error,
  hint,
  required,
  hideLabel,
  className,
  children,
}: FieldProps) {
  const id = useId()
  const hintId = hint ? `${id}-hint` : undefined
  const errorId = error ? `${id}-error` : undefined
  const describedBy = [errorId, hintId].filter(Boolean).join(' ') || undefined

  return (
    <FieldContext.Provider value={{ id, describedBy, invalid: Boolean(error) }}>
      <div className={cn('flex flex-col gap-1.5', className)}>
        {label && (
          <label
            htmlFor={id}
            className={cn('text-xs font-medium text-muted', hideLabel && 'sr-only')}
          >
            {label}
            {required && (
              <span className="text-danger" aria-hidden>
                {' '}
                *
              </span>
            )}
          </label>
        )}
        {children}
        {error ? (
          <p id={errorId} role="alert" className="text-xs text-danger">
            {error}
          </p>
        ) : (
          hint && (
            <p id={hintId} className="text-xs text-muted">
              {hint}
            </p>
          )
        )}
      </div>
    </FieldContext.Provider>
  )
}
