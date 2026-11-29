import type { FieldValues, Path, UseFormSetError } from 'react-hook-form'
import { toApiError } from '@/lib/api/errors'

/**
 * Puts a 422 response's `errors.{field}[0]` on the matching React Hook Form fields.
 * Nested Laravel keys (`files.0`, `entries.2.content`) map to RHF paths as they are.
 * Returns true when the error was a validation error, so the caller can skip its own toast.
 */
export function applyServerErrors<T extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<T>,
): boolean {
  const apiError = toApiError(error)
  if (!apiError.isValidation) return false

  let first = true
  for (const [field, messages] of Object.entries(apiError.errors)) {
    const message = messages[0]
    if (!message) continue
    setError(field as Path<T>, { type: 'server', message }, { shouldFocus: first })
    first = false
  }
  return true
}
