import { AxiosHeaders, isAxiosError } from 'axios'
import type { ApiEnvelope, ValidationErrors } from '@/types/api'

/**
 * The one error type the rest of the app deals with.
 * Built from any Axios failure (HTTP error, network error, timeout).
 */
export class ApiError extends Error {
  /** HTTP status, or 0 when the request never got an answer (offline, CORS, timeout). */
  readonly status: number
  /** `errors` from a 422 response. */
  readonly errors: ValidationErrors
  /** `X-Request-Id` response header, for bug reports. */
  readonly requestId: string | null
  /** Seconds from the `Retry-After` header (429). */
  readonly retryAfter: number | null

  constructor(params: {
    message: string
    status: number
    errors?: ValidationErrors
    requestId?: string | null
    retryAfter?: number | null
  }) {
    super(params.message)
    this.name = 'ApiError'
    this.status = params.status
    this.errors = params.errors ?? {}
    this.requestId = params.requestId ?? null
    this.retryAfter = params.retryAfter ?? null
  }

  get isNetworkError(): boolean {
    return this.status === 0
  }

  get isValidation(): boolean {
    return this.status === 422
  }

  get isNotFound(): boolean {
    return this.status === 404
  }

  get isForbidden(): boolean {
    return this.status === 403
  }

  /** First message for a field, e.g. `error.fieldError('email')`. */
  fieldError(field: string): string | undefined {
    return this.errors[field]?.[0]
  }
}

const FALLBACK_MESSAGES: Record<number, string> = {
  0: 'Cannot reach the server. Check your connection and try again.',
  401: 'Your session has expired. Please sign in again.',
  403: "You don't have permission to do that.",
  404: 'Resource not found.',
  422: 'Please check the highlighted fields.',
  429: 'Too many requests. Please wait a moment.',
  500: 'Something went wrong on our side. Please try again.',
  503: 'Service unavailable. Please try again later.',
}

function fallbackMessage(status: number): string {
  return FALLBACK_MESSAGES[status] ?? FALLBACK_MESSAGES[500]!
}

/** Axios hands interceptors an AxiosHeaders instance; anything else has no headers to read. */
function readHeader(headers: unknown, name: string): string | null {
  if (!(headers instanceof AxiosHeaders)) return null
  const value = headers.get(name)
  return typeof value === 'string' && value !== '' ? value : null
}

export function toApiError(error: unknown): ApiError {
  if (error instanceof ApiError) return error

  if (isAxiosError<Partial<ApiEnvelope<unknown>>>(error)) {
    const response = error.response
    if (!response) {
      return new ApiError({ message: fallbackMessage(0), status: 0 })
    }

    const body = response.data
    const retryAfterHeader = readHeader(response.headers, 'Retry-After')
    const retryAfter = retryAfterHeader ? Number.parseInt(retryAfterHeader, 10) : null

    return new ApiError({
      message:
        typeof body?.message === 'string' && body.message
          ? body.message
          : fallbackMessage(response.status),
      status: response.status,
      errors: body?.errors ?? {},
      requestId: readHeader(response.headers, 'X-Request-Id'),
      retryAfter: Number.isFinite(retryAfter) ? retryAfter : null,
    })
  }

  return new ApiError({
    message: error instanceof Error ? error.message : fallbackMessage(500),
    status: 500,
  })
}
