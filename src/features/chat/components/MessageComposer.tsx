import { Paperclip, SendHorizonal, X } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'
import type { KeyboardEvent } from 'react'
import { Avatar, Button } from '@/components/ui'
import {
  ALLOWED_EXTENSIONS,
  MAX_FILE_SIZE_MB,
  MAX_FILES_PER_UPLOAD,
} from '@/features/files/constants'
import { notify } from '@/lib/notify'
import { cn } from '@/lib/utils'
import type { UserSummary } from '@/types/models'

const MAX_LENGTH = 5000

export interface ComposerValues {
  body: string
  mentionIds: number[]
  files: File[]
}

export interface MessageComposerProps {
  onSubmit: (values: ComposerValues) => Promise<unknown> | void
  /** People who can be @mentioned. */
  mentionable: UserSummary[]
  initialBody?: string
  allowFiles?: boolean
  focusOnMount?: boolean
  placeholder?: string
  submitLabel?: string
  onCancel?: () => void
}

/**
 * "Write a message": Enter sends, Shift+Enter adds a line, the paperclip attaches files,
 * "@" opens a list of people to mention (↑ ↓ Enter / Tab, Esc closes it).
 * A mention counts when "@Name" is still in the text when sending.
 */
export function MessageComposer({
  onSubmit,
  mentionable,
  initialBody = '',
  allowFiles = true,
  focusOnMount,
  placeholder = 'Write a message',
  submitLabel,
  onCancel,
}: MessageComposerProps) {
  const id = useId()
  const textarea = useRef<HTMLTextAreaElement>(null)
  const fileInput = useRef<HTMLInputElement>(null)
  const [body, setBody] = useState(initialBody)
  const [files, setFiles] = useState<File[]>([])
  const [picked, setPicked] = useState<UserSummary[]>([])
  const [mention, setMention] = useState<{ query: string; start: number } | null>(null)
  const [active, setActive] = useState(0)
  const [sending, setSending] = useState(false)

  const suggestions = mention
    ? mentionable
        .filter((user) => user.name.toLowerCase().includes(mention.query.toLowerCase()))
        .slice(0, 6)
    : []

  // "@ali" right before the caret opens the list.
  const updateMention = (value: string, caret: number) => {
    const match = /(^|\s)@([^\s@]{0,30})$/.exec(value.slice(0, caret))
    setMention(match ? { query: match[2] ?? '', start: caret - (match[2]?.length ?? 0) - 1 } : null)
    setActive(0)
  }

  const insertMention = (user: UserSummary) => {
    if (!mention || !textarea.current) return
    const caret = textarea.current.selectionStart
    const next = `${body.slice(0, mention.start)}@${user.name} ${body.slice(caret)}`
    setBody(next)
    setPicked((current) =>
      current.some((item) => item.id === user.id) ? current : [...current, user],
    )
    setMention(null)
    const position = mention.start + user.name.length + 2
    requestAnimationFrame(() => {
      textarea.current?.focus()
      textarea.current?.setSelectionRange(position, position)
    })
  }

  const submit = async () => {
    const text = body.trim()
    if ((!text && files.length === 0) || sending) return
    const mentionIds = picked
      .filter((user) => text.includes(`@${user.name}`))
      .map((user) => user.id)
    setSending(true)
    try {
      await onSubmit({ body: text, mentionIds, files })
      setBody('')
      setFiles([])
      setPicked([])
    } finally {
      setSending(false)
    }
  }

  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (suggestions.length > 0) {
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault()
        const step = event.key === 'ArrowDown' ? 1 : -1
        setActive((index) => (index + step + suggestions.length) % suggestions.length)
        return
      }
      if (event.key === 'Enter' || event.key === 'Tab') {
        event.preventDefault()
        insertMention(suggestions[active]!)
        return
      }
      if (event.key === 'Escape') {
        event.preventDefault()
        event.stopPropagation()
        setMention(null)
        return
      }
    }
    if (event.key === 'Escape' && onCancel) {
      event.preventDefault()
      onCancel()
      return
    }
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault()
      void submit()
    }
  }

  const addFiles = (incoming: File[]) => {
    const accepted: File[] = []
    for (const file of incoming) {
      const ext = file.name.split('.').pop()?.toLowerCase() ?? ''
      if (!(ALLOWED_EXTENSIONS as readonly string[]).includes(ext)) {
        notify.error(`${file.name}: this file type is not allowed.`)
      } else if (file.size > MAX_FILE_SIZE_MB * 1024 * 1024) {
        notify.error(`${file.name}: larger than ${MAX_FILE_SIZE_MB} MB.`)
      } else {
        accepted.push(file)
      }
    }
    setFiles((current) => [...current, ...accepted].slice(0, MAX_FILES_PER_UPLOAD))
  }

  // Only where focus is expected to move (editing a message, opening a thread).
  useEffect(() => {
    if (focusOnMount) textarea.current?.focus()
  }, [focusOnMount, textarea])

  const listId = `${id}-mentions`
  const activeSuggestion = suggestions[active]

  return (
    <div className="relative">
      {suggestions.length > 0 && (
        <div
          id={listId}
          role="listbox"
          aria-label="People to mention"
          className="absolute inset-x-0 bottom-full z-20 mb-2 max-h-56 overflow-y-auto rounded-lg border border-border bg-surface p-1 shadow-lg"
        >
          {suggestions.map((user, index) => (
            // Keyboard selection happens in the textarea (aria-activedescendant).
            <div
              key={user.id}
              id={`${listId}-${user.id}`}
              role="option"
              tabIndex={-1}
              aria-selected={index === active}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => insertMention(user)}
              onKeyDown={(event) => event.key === 'Enter' && insertMention(user)}
              className={cn(
                'flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-sm',
                index === active && 'bg-surface-muted',
              )}
            >
              <Avatar name={user.name} src={user.avatar_url} size="xs" />
              {user.name}
            </div>
          ))}
        </div>
      )}

      {files.length > 0 && (
        <ul className="mb-2 flex flex-wrap gap-1.5" aria-label="Files to send">
          {files.map((file, index) => (
            <li
              key={`${file.name}-${index}`}
              className="flex items-center gap-1 rounded-full bg-surface-muted py-0.5 ps-2.5 pe-1 text-xs"
            >
              <span className="max-w-40 truncate">{file.name}</span>
              <button
                type="button"
                onClick={() => setFiles((current) => current.filter((_, i) => i !== index))}
                className="rounded-full p-0.5 text-muted hover:text-danger"
                aria-label={`Remove ${file.name}`}
              >
                <X className="size-3" />
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="flex items-end gap-2">
        <div className="flex flex-1 items-end rounded-xl border border-border bg-surface px-3 py-2 focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20">
          <label htmlFor={id} className="sr-only">
            Message
          </label>
          <textarea
            ref={textarea}
            id={id}
            rows={1}
            maxLength={MAX_LENGTH}
            value={body}
            placeholder={placeholder}
            role="combobox"
            aria-expanded={suggestions.length > 0}
            aria-controls={listId}
            aria-autocomplete="list"
            aria-activedescendant={
              activeSuggestion ? `${listId}-${activeSuggestion.id}` : undefined
            }
            onChange={(event) => {
              setBody(event.target.value)
              updateMention(event.target.value, event.target.selectionStart)
            }}
            onKeyDown={onKeyDown}
            onBlur={() => window.setTimeout(() => setMention(null), 150)}
            className="[field-sizing:content] max-h-40 min-h-6 flex-1 resize-none bg-transparent text-sm placeholder:text-subtle focus:outline-none"
          />
          {allowFiles && (
            <>
              <button
                type="button"
                onClick={() => fileInput.current?.click()}
                className="ms-2 rounded p-1 text-muted hover:text-foreground"
                aria-label="Attach files"
              >
                <Paperclip className="size-4" />
              </button>
              <input
                ref={fileInput}
                type="file"
                multiple
                tabIndex={-1}
                aria-hidden
                className="sr-only"
                accept={ALLOWED_EXTENSIONS.map((ext) => `.${ext}`).join(',')}
                onChange={(event) => {
                  addFiles([...(event.target.files ?? [])])
                  event.target.value = ''
                }}
              />
            </>
          )}
        </div>
        {onCancel && (
          <Button variant="ghost" onClick={onCancel} disabled={sending}>
            Cancel
          </Button>
        )}
        <Button
          size={submitLabel ? 'md' : 'icon'}
          className={submitLabel ? undefined : 'size-10 rounded-xl'}
          loading={sending}
          disabled={!body.trim() && files.length === 0}
          onClick={() => void submit()}
          aria-label={submitLabel ? undefined : 'Send message'}
        >
          {submitLabel ?? (!sending && <SendHorizonal />)}
        </Button>
      </div>
    </div>
  )
}
