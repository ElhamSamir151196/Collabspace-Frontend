import { ChevronDown } from 'lucide-react'
import type { ComponentProps } from 'react'
import { cn } from '@/lib/utils'
import { controlClasses, useControlProps } from './control'

export interface SelectOption {
  value: string
  label: string
  disabled?: boolean
}

export interface SelectProps extends Omit<ComponentProps<'select'>, 'children'> {
  options: SelectOption[]
  /** First, empty option (e.g. "Select report type" / "All projects"). */
  placeholder?: string
  /** "pill" = the small rounded filters in the Figma ("Project 1 ⌄", "My Task ⌄"). */
  variant?: 'default' | 'pill'
}

/**
 * Native <select>: keyboard, screen reader and mobile pickers work out of the box.
 * A custom listbox is only worth it where options need avatars / icons.
 */
export function Select({
  options,
  placeholder,
  variant = 'default',
  className,
  ...props
}: SelectProps) {
  const control = useControlProps(props)

  return (
    <div className={cn('relative', variant === 'pill' ? 'inline-block' : 'w-full')}>
      <select
        {...props}
        {...control}
        className={cn(
          controlClasses,
          'cursor-pointer appearance-none pe-9',
          variant === 'default' ? 'h-10 ps-3' : 'h-8 rounded-full ps-3 text-xs font-medium',
          className,
        )}
      >
        {placeholder !== undefined && <option value="">{placeholder}</option>}
        {options.map((option) => (
          <option key={option.value} value={option.value} disabled={option.disabled}>
            {option.label}
          </option>
        ))}
      </select>
      <ChevronDown
        aria-hidden
        className="pointer-events-none absolute inset-y-0 end-3 my-auto size-4 text-muted"
      />
    </div>
  )
}
