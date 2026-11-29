/**
 * Query string format the Laravel backend understands:
 * - booleans as `1` / `0` (Laravel's `boolean` rule rejects the strings "true" / "false")
 * - arrays as `key[]=a&key[]=b`
 * - `undefined`, `null` and empty strings are left out, so unset filters are not sent
 */
export function serializeParams(params: Record<string, unknown>): string {
  const search = new URLSearchParams()

  const append = (key: string, value: unknown) => {
    if (value === undefined || value === null || value === '') return
    if (typeof value === 'boolean') {
      search.append(key, value ? '1' : '0')
    } else if (value instanceof Date) {
      search.append(key, value.toISOString())
    } else {
      search.append(key, String(value))
    }
  }

  for (const [key, value] of Object.entries(params)) {
    if (Array.isArray(value)) {
      for (const item of value) append(`${key}[]`, item)
    } else {
      append(key, value)
    }
  }

  return search.toString()
}
