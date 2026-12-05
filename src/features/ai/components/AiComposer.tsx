import { SendHorizonal } from 'lucide-react'
import { useState } from 'react'
import type { FormEvent, KeyboardEvent } from 'react'
import { Button } from '@/components/ui'

const MAX_LENGTH = 4000

export interface AiComposerProps {
  onSend: (text: string) => void
  pending: boolean
  disabled?: boolean
  placeholder?: string
  /** Text put back after a failed send. */
  restore?: string
}

/** "ask me anything about…" (Figma): Enter sends, Shift+Enter starts a new line. */
export function AiComposer({
  onSend,
  pending,
  disabled = false,
  placeholder = 'Ask me anything about your projects, tasks, meetings…',
  restore,
}: AiComposerProps) {
  const [text, setText] = useState(restore ?? '')
  const blocked = disabled || pending

  const send = () => {
    const value = text.trim()
    if (!value || blocked) return
    onSend(value)
    setText('')
  }

  const submit = (event: FormEvent) => {
    event.preventDefault()
    send()
  }

  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault()
      send()
    }
  }

  return (
    <form
      onSubmit={submit}
      className="rounded-card border border-border bg-surface p-3 shadow-card focus-within:border-primary"
    >
      <label htmlFor="ai-composer" className="sr-only">
        Message to the AI assistant
      </label>
      <textarea
        id="ai-composer"
        rows={2}
        maxLength={MAX_LENGTH}
        value={text}
        onChange={(event) => setText(event.target.value)}
        onKeyDown={onKeyDown}
        placeholder={placeholder}
        disabled={disabled}
        className="w-full resize-none bg-transparent text-sm outline-none placeholder:text-muted disabled:cursor-not-allowed"
      />
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] text-subtle">
          {text.length > MAX_LENGTH - 200
            ? `${text.length}/${MAX_LENGTH}`
            : 'Shift + Enter for a new line'}
        </span>
        <Button type="submit" size="sm" pill loading={pending} disabled={disabled || !text.trim()}>
          Submit <SendHorizonal />
        </Button>
      </div>
    </form>
  )
}
