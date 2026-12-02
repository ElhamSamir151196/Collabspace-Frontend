import { Search, X } from 'lucide-react'
import { useId, useRef, useState } from 'react'
import type { KeyboardEvent } from 'react'
import { Avatar } from '@/components/ui'
import { controlClasses } from '@/components/ui/control'
import { useDebouncedValue } from '@/lib/hooks'
import { cn } from '@/lib/utils'
import type { UserSummary } from '@/types/models'
import { useUserSearch } from '../hooks'

export interface UserPickerProps {
  value: UserSummary[]
  onChange: (users: UserSummary[]) => void
  /** People who can't be picked (e.g. already in the project). */
  excludeIds?: number[]
  label: string
  placeholder?: string
  disabled?: boolean
  /**
   * Pick from this list (filtered by name here) instead of searching every user,
   * e.g. the project members for task assignees.
   */
  options?: UserSummary[]
}

/**
 * Search people by name and pick several (chips with a remove button).
 * Keyboard: ↑ / ↓ to move, Enter to pick, Esc to close, Backspace on an empty box
 * removes the last chip. Built as an ARIA combobox.
 */
export function UserPicker({
  value,
  onChange,
  excludeIds = [],
  label,
  placeholder = 'Search people',
  disabled,
  options: fixedOptions,
}: UserPickerProps) {
  const id = useId()
  const listId = `${id}-list`
  const inputRef = useRef<HTMLInputElement>(null)
  const [text, setText] = useState('')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const term = useDebouncedValue(text.trim(), 250)
  const results = useUserSearch(term, open && fixedOptions === undefined)

  const hidden = new Set([...excludeIds, ...value.map((user) => user.id)])
  const candidates =
    fixedOptions?.filter((user) => user.name.toLowerCase().includes(term.toLowerCase())) ??
    results.data ??
    []
  const options = candidates.filter((user) => !hidden.has(user.id))
  const searching = fixedOptions === undefined && results.isPending

  const pick = (user: UserSummary) => {
    onChange([...value, user])
    setText('')
    setActive(0)
    inputRef.current?.focus()
  }

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setOpen(true)
      setActive((index) => Math.min(index + 1, options.length - 1))
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setActive((index) => Math.max(index - 1, 0))
    } else if (event.key === 'Enter') {
      // Never submit the surrounding form from the search box.
      event.preventDefault()
      const option = options[active]
      if (open && option) pick(option)
    } else if (event.key === 'Escape' && open) {
      event.stopPropagation()
      setOpen(false)
    } else if (event.key === 'Backspace' && text === '' && value.length > 0) {
      onChange(value.slice(0, -1))
    }
  }

  const activeOption = open ? options[active] : undefined

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-xs font-medium text-muted">
        {label}
      </label>
      <div className="relative">
        <Search
          aria-hidden
          className="pointer-events-none absolute inset-y-0 start-3 my-auto size-4 text-subtle"
        />
        <input
          ref={inputRef}
          id={id}
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={activeOption ? `${listId}-${activeOption.id}` : undefined}
          autoComplete="off"
          disabled={disabled}
          value={text}
          placeholder={placeholder}
          onChange={(event) => {
            setText(event.target.value)
            setOpen(true)
            setActive(0)
          }}
          onFocus={() => setOpen(true)}
          // Delay so a click on an option lands before the list closes.
          onBlur={() => window.setTimeout(() => setOpen(false), 150)}
          onKeyDown={onKeyDown}
          className={cn(controlClasses, 'h-10 ps-9 pe-3')}
        />
        {open && (
          <div
            id={listId}
            role="listbox"
            aria-label={label}
            className="absolute inset-x-0 top-full z-20 mt-1 max-h-56 overflow-y-auto rounded-lg border border-border bg-surface p-1 shadow-lg"
          >
            {searching ? (
              <p className="px-3 py-2 text-xs text-muted">Searching…</p>
            ) : options.length === 0 ? (
              <p className="px-3 py-2 text-xs text-muted">No people found</p>
            ) : (
              options.map((user, index) => (
                // Keyboard selection happens on the input (aria-activedescendant).
                <div
                  key={user.id}
                  id={`${listId}-${user.id}`}
                  role="option"
                  tabIndex={-1}
                  aria-selected={index === active}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => pick(user)}
                  // Only reached by mouse (tabIndex -1); kept for completeness.
                  onKeyDown={(event) => event.key === 'Enter' && pick(user)}
                  onMouseEnter={() => setActive(index)}
                  className={cn(
                    'flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-sm',
                    index === active && 'bg-surface-muted',
                  )}
                >
                  <Avatar name={user.name} src={user.avatar_url} size="xs" />
                  <span className="min-w-0 flex-1 truncate">{user.name}</span>
                  {user.job_title && (
                    <span className="truncate text-[11px] text-muted">{user.job_title}</span>
                  )}
                </div>
              ))
            )}
          </div>
        )}
      </div>

      {value.length > 0 && (
        <ul className="flex flex-wrap gap-1.5" aria-label={`Selected ${label.toLowerCase()}`}>
          {value.map((user) => (
            <li
              key={user.id}
              className="flex items-center gap-1.5 rounded-full bg-surface-muted py-0.5 ps-0.5 pe-2 text-xs"
            >
              <Avatar name={user.name} src={user.avatar_url} size="xs" />
              {user.name}
              <button
                type="button"
                disabled={disabled}
                onClick={() => onChange(value.filter((item) => item.id !== user.id))}
                className="rounded-full p-0.5 text-muted hover:text-danger"
                aria-label={`Remove ${user.name}`}
              >
                <X className="size-3" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
