import axios, { isAxiosError } from 'axios'
import type { AxiosRequestConfig } from 'axios'
import { currentSocketId } from '@/lib/echo'
import { env } from '@/lib/env'
import { notify } from '@/lib/notify'
import type { ApiEnvelope, ApiMeta, Paginated } from '@/types/api'
import { toApiError } from './errors'
import type { ApiError } from './errors'
import { serializeParams } from './params'
import { tokenStorage } from './token'

declare module 'axios' {
  interface AxiosRequestConfig {
    /**
     * Skip the global toasts for this request (403 / 429 / 503 / 5xx / offline),
     * when the caller shows the error itself.
     */
    silent?: boolean
    /**
     * Endpoint that works without a session (login, register, password reset ...).
     * A 401 there is a normal answer (e.g. wrong password), not an expired session.
     */
    public?: boolean
  }
}

/** Result of a write request: the data plus the backend message for the toast. */
export interface ApiResult<T> {
  data: T
  message: string | null
  meta: ApiMeta
}

type UnauthorizedHandler = () => void

let onUnauthorized: UnauthorizedHandler = () => {
  tokenStorage.clear()
  if (!window.location.pathname.startsWith('/login')) {
    const redirect = encodeURIComponent(window.location.pathname + window.location.search)
    window.location.assign(`/login?redirect=${redirect}`)
  }
}

/** The auth feature replaces the default (hard redirect) with a store reset + router navigation. */
export function setUnauthorizedHandler(handler: UnauthorizedHandler): void {
  onUnauthorized = handler
}

export const http = axios.create({
  baseURL: env.VITE_API_URL,
  timeout: 30_000,
  headers: { Accept: 'application/json' },
  paramsSerializer: { serialize: serializeParams },
})

http.interceptors.request.use((config) => {
  const token = tokenStorage.getAccessToken()
  if (token) {
    config.headers.set('Authorization', `Bearer ${token}`)
  }
  // Lets the API skip this browser tab when it broadcasts the change ("toOthers").
  const socketId = currentSocketId()
  if (socketId) config.headers.set('X-Socket-ID', socketId)
  return config
})

http.interceptors.response.use(
  (response) => response,
  (rawError: unknown) => {
    const error = toApiError(rawError)
    const config: AxiosRequestConfig | undefined = isAxiosError(rawError)
      ? rawError.config
      : undefined

    if (error.requestId) {
      console.error(`[API ${error.status}] ${error.message} (X-Request-Id: ${error.requestId})`)
    }

    handleGlobally(error, config)
    return Promise.reject(error)
  },
)

function handleGlobally(error: ApiError, config: AxiosRequestConfig | undefined): void {
  // A 401 on a protected endpoint = no valid session (missing, expired or revoked token).
  // On public endpoints (e.g. wrong password on /auth/login) the caller handles it.
  if (error.status === 401) {
    if (!config?.public) onUnauthorized()
    return
  }

  // 404 (not-found state) and 422 with field errors (form errors) are handled where they
  // happen. A 422 without field errors is a business rule ("This team still has tasks in
  // the project"), so it gets a toast like any other error.
  const isFormError = error.isValidation && Object.keys(error.errors).length > 0
  if (config?.silent || error.status === 404 || isFormError) return

  if (error.status === 429) {
    notify.warning(
      error.retryAfter
        ? `Too many requests. Try again in ${error.retryAfter} seconds.`
        : error.message,
    )
    return
  }

  const reference = error.requestId ? `Reference: ${error.requestId}` : undefined
  notify.error(error.message, reference)
}

// ---------------------------------------------------------------------------
// Typed helpers: unwrap the { success, message, data, meta } envelope.
// ---------------------------------------------------------------------------

function toResult<T>(body: ApiEnvelope<T>): ApiResult<T> {
  return { data: body.data, message: body.message, meta: body.meta ?? {} }
}

export const api = {
  /** GET a single resource; resolves to `data`. */
  async get<T>(url: string, params?: object, config?: AxiosRequestConfig): Promise<T> {
    const response = await http.get<ApiEnvelope<T>>(url, { ...config, params })
    return response.data.data
  },

  /** GET a paginated list; resolves to `{ items, pagination, meta }`. */
  async list<T>(url: string, params?: object, config?: AxiosRequestConfig): Promise<Paginated<T>> {
    const response = await http.get<ApiEnvelope<T[]>>(url, { ...config, params })
    const meta = response.data.meta ?? {}
    return {
      items: response.data.data,
      meta,
      pagination: meta.pagination ?? {
        current_page: null,
        per_page: null,
        total: null,
        last_page: null,
        next_cursor: null,
        prev_cursor: null,
      },
    }
  },

  async post<T>(url: string, body?: unknown, config?: AxiosRequestConfig): Promise<ApiResult<T>> {
    const response = await http.post<ApiEnvelope<T>>(url, body, config)
    return toResult(response.data)
  },

  async put<T>(url: string, body?: unknown, config?: AxiosRequestConfig): Promise<ApiResult<T>> {
    const response = await http.put<ApiEnvelope<T>>(url, body, config)
    return toResult(response.data)
  },

  async patch<T>(url: string, body?: unknown, config?: AxiosRequestConfig): Promise<ApiResult<T>> {
    const response = await http.patch<ApiEnvelope<T>>(url, body, config)
    return toResult(response.data)
  },

  async delete<T = null>(url: string, config?: AxiosRequestConfig): Promise<ApiResult<T>> {
    const response = await http.delete<ApiEnvelope<T>>(url, config)
    return toResult(response.data)
  },
}
