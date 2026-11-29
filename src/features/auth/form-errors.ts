import type { FieldValues, UseFormSetError } from 'react-hook-form'
import { toApiError } from '@/lib/api/errors'
import { applyServerErrors } from '@/lib/forms'

/**
 * Error handling shared by the auth forms:
 * 422 → messages on the fields; anything else (wrong password 401, deactivated 403,
 * too many attempts 429, server down) → one message at the top of the form (`errors.root`).
 */
export function handleAuthError<T extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<T>,
) {
  if (applyServerErrors(error, setError)) return

  const apiError = toApiError(error)
  const message =
    apiError.status === 429 && apiError.retryAfter
      ? `Too many attempts. Please try again in ${apiError.retryAfter} seconds.`
      : apiError.message

  setError('root.server', { type: String(apiError.status), message })
}
