import type { AriaAttributes } from 'react'
import { useFieldControl } from './field-context'

/** Shared look for text inputs, textareas and selects. */
export const controlClasses =
  'w-full rounded-lg border border-border bg-surface text-sm text-foreground placeholder:text-subtle transition-colors ' +
  'focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20 ' +
  'disabled:cursor-not-allowed disabled:bg-surface-muted disabled:text-muted ' +
  'aria-invalid:border-danger aria-invalid:focus-visible:ring-danger/20'

interface ControlProps {
  id?: string
  'aria-invalid'?: AriaAttributes['aria-invalid']
  'aria-describedby'?: string
}

/**
 * id / aria-invalid / aria-describedby for a control: from its own props first,
 * otherwise from the surrounding `<Field>`.
 */
export function useControlProps(props: ControlProps): ControlProps {
  const field = useFieldControl()
  return {
    id: props.id ?? field?.id,
    'aria-invalid': props['aria-invalid'] ?? (field?.invalid || undefined),
    'aria-describedby': props['aria-describedby'] ?? field?.describedBy,
  }
}
