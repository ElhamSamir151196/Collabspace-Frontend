import { useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'react-router'
import { useDebouncedValue } from './hooks'

/**
 * Filters kept in the URL (?project=alpha&scope=mine), so a filtered view survives
 * a reload, the back button, and can be shared. `set(key, undefined)` removes the key.
 */
export function useUrlParams() {
  const [params, setParams] = useSearchParams()

  const set = useCallback(
    (key: string, value: string | undefined, options: { resetPage?: boolean } = {}) =>
      setParams(
        (current) => {
          const next = new URLSearchParams(current)
          if (value) next.set(key, value)
          else next.delete(key)
          if (options.resetPage ?? key !== 'page') next.delete('page')
          return next
        },
        { replace: true },
      ),
    [setParams],
  )

  return { params, set }
}

/**
 * A search box backed by `?search=`: the box updates at once, the URL (and so the
 * request) only after typing stops.
 */
export function useUrlSearch(key = 'search', delay = 350) {
  const { params, set } = useUrlParams()
  const [text, setText] = useState(params.get(key) ?? '')
  const debounced = useDebouncedValue(text.trim(), delay)

  useEffect(() => {
    set(key, debounced || undefined)
  }, [debounced, key, set])

  return { text, setText, value: params.get(key) ?? '' }
}
