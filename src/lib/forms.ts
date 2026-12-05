import type { FieldValues, Path, UseFormSetError } from 'react-hook-form'
import { toApiError } from '@/lib/api/errors'
import { notify } from '@/lib/notify'

/**
 * Puts a 422 response's `errors.{field}[0]` on the matching React Hook Form fields.
 * Nested Laravel keys (`entries.2.content`) map to RHF paths as they are.
 *
 * `fieldMap` renames API fields whose form field is called differently; it matches the
 * first segment, so `{ guest_ids: 'guests' }` also sends `guest_ids.3` to `guests`.
 *
 * Returns true when the error was a validation error, so the caller can skip its own message.
 */
export function applyServerErrors<T extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<T>,
  fieldMap: Record<string, Path<T>> = {},
): boolean {
  const apiError = toApiError(error)
  // A 422 without field errors is a business rule message, not a form error.
  if (!apiError.isValidation || Object.keys(apiError.errors).length === 0) return false

  const applied = new Set<string>()
  let first = true
  for (const [field, messages] of Object.entries(apiError.errors)) {
    const message = messages[0]
    if (!message) continue
    const target = fieldMap[field.split('.')[0] ?? field] ?? field
    // Several `files.N` errors land on one field: keep the first message.
    if (applied.has(target)) continue
    applied.add(target)
    setError(target as Path<T>, { type: 'server', message }, { shouldFocus: first })
    first = false
  }
  return true
}

/**
 * For actions without form fields (e.g. "Add" people): a 422 with field errors would show
 * nowhere (the API client only toasts 422s without fields), so its first message becomes a toast.
 */
export function notifyFieldErrors(error: unknown): void {
  const apiError = toApiError(error)
  const first = Object.values(apiError.errors)[0]?.[0]
  if (apiError.status === 422 && first) notify.error(first)
}
