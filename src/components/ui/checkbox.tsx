import { useId } from 'react'
import type { ComponentProps, ReactNode } from 'react'
import { cn } from '@/lib/utils'

export interface CheckboxProps extends Omit<ComponentProps<'input'>, 'type'> {
  label: ReactNode
}

/** Native checkbox with the brand color ("Remember Me"). */
export function Checkbox({ label, className, id, ...props }: CheckboxProps) {
  const generatedId = useId()
  const inputId = id ?? generatedId

  return (
    <label
      htmlFor={inputId}
      className={cn('inline-flex cursor-pointer items-center gap-2 text-sm', className)}
    >
      <input
        id={inputId}
        type="checkbox"
        className="size-4 cursor-pointer rounded accent-primary"
        {...props}
      />
      {label}
    </label>
  )
}
