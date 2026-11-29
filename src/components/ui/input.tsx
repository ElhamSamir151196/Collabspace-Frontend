import type { ComponentProps, ReactNode } from 'react'
import { cn } from '@/lib/utils'
import { controlClasses, useControlProps } from './control'

export interface InputProps extends ComponentProps<'input'> {
  /** Icon inside the input, on the start side (mail, lock, search ...). */
  leadingIcon?: ReactNode
  /** Element inside the input, on the end side (e.g. show-password button). */
  trailing?: ReactNode
}

export function Input({ className, leadingIcon, trailing, ...props }: InputProps) {
  const control = useControlProps(props)

  return (
    <div className="relative">
      {leadingIcon && (
        <span className="pointer-events-none absolute inset-y-0 start-3 flex items-center text-subtle [&_svg]:size-4">
          {leadingIcon}
        </span>
      )}
      <input
        {...props}
        {...control}
        className={cn(
          controlClasses,
          'h-10 px-3',
          Boolean(leadingIcon) && 'ps-9',
          Boolean(trailing) && 'pe-10',
          className,
        )}
      />
      {trailing && <span className="absolute inset-y-0 end-1 flex items-center">{trailing}</span>}
    </div>
  )
}

export function Textarea({ className, rows = 4, ...props }: ComponentProps<'textarea'>) {
  const control = useControlProps(props)
  return (
    <textarea
      rows={rows}
      {...props}
      {...control}
      className={cn(controlClasses, 'resize-y px-3 py-2', className)}
    />
  )
}
