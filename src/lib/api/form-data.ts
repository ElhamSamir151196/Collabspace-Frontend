/**
 * Builds the multipart body Laravel expects from a plain object:
 * - arrays as `key[]` (files → `files[]`, ids → `team_ids[]`)
 * - booleans as `1` / `0`
 * - `undefined` / `null` left out (use '' to clear a field explicitly)
 */
export function toFormData(values: Record<string, unknown>): FormData {
  const form = new FormData()

  const append = (key: string, value: unknown) => {
    if (value === undefined || value === null) return
    if (value instanceof Blob) form.append(key, value)
    else if (typeof value === 'boolean') form.append(key, value ? '1' : '0')
    else form.append(key, String(value))
  }

  for (const [key, value] of Object.entries(values)) {
    if (Array.isArray(value)) {
      for (const item of value) append(`${key}[]`, item)
    } else {
      append(key, value)
    }
  }
  return form
}
