import type { operations } from './openapi'

/**
 * The backend wraps every response in the same envelope (App\Support\ApiResponse):
 * { success, message, data, meta?, errors? }
 */
export interface ApiEnvelope<T> {
  success: boolean
  message: string | null
  data: T
  meta?: ApiMeta
  errors?: ValidationErrors
}

export interface Pagination {
  current_page: number | null
  per_page: number | null
  total: number | null
  last_page: number | null
  next_cursor: string | null
  prev_cursor: string | null
}

/** `pagination` on paginated lists; some lists add their own keys (e.g. notifications `unread_count`). */
export type ApiMeta = { pagination?: Pagination } & Record<string, unknown>

/** 422 body: `{ field: ["first message", ...] }` */
export type ValidationErrors = Record<string, string[]>

/** A page of results, as returned by the list helpers in `lib/api`. */
export interface Paginated<T> {
  items: T[]
  pagination: Pagination
  meta: ApiMeta
}

/** Every backend enum is exposed as `{ value, label }`, e.g. `{ value: 'pending', label: 'To-do' }`. */
export interface EnumValue<V extends string = string> {
  value: V
  label: string
}

/** Common query parameters accepted by every list endpoint. */
export interface ListParams {
  page?: number
  /** Max 100. */
  per_page?: number
  /** Column name, `-` prefix for descending: `-created_at`. */
  sort?: string
  search?: string
}

/** ISO 8601 date-time string as sent by the API. */
export type IsoDateTime = string
/** `Y-m-d` date string. */
export type IsoDate = string

/**
 * Request body type for an operation in `openapi.yaml`.
 * Example: `RequestBody<'authLogin'>`.
 *
 * Only request bodies are typed from the spec: the generated spec has no response
 * schemas, so response types are written by hand from the backend API Resources.
 */
export type RequestBody<Op extends keyof operations> = operations[Op] extends {
  requestBody?: { content: { 'application/json': infer B } }
}
  ? B
  : operations[Op] extends { requestBody?: { content: { 'multipart/form-data': infer M } } }
    ? M
    : never
