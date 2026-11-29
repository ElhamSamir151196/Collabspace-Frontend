import { createContext, useContext } from 'react'

export interface FieldContextValue {
  id: string
  describedBy: string | undefined
  invalid: boolean
}

export const FieldContext = createContext<FieldContextValue | null>(null)

/** The id and ARIA state of the surrounding `<Field>`, or null outside one. */
export function useFieldControl(): FieldContextValue | null {
  return useContext(FieldContext)
}
