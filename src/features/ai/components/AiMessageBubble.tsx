import { Check, Copy, Sparkles } from 'lucide-react'
import { useState } from 'react'
import { Avatar } from '@/components/ui'
import { Markdown } from '@/components/ui/markdown'
import { useCurrentUser } from '@/features/auth/hooks'
import { formatTime } from '@/lib/format'
import { cn } from '@/lib/utils'
import type { AiMessage } from '../types'

/** The assistant's round "CB" mark (Figma). */
export function AssistantMark() {
  return (
    <span
      aria-hidden
      className="inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-primary-soft text-[11px] font-semibold text-primary"
    >
      <Sparkles className="size-4" />
    </span>
  )
}

/** One message: my questions on the right, the assistant's answers (Markdown) on the left. */
export function AiMessageBubble({ message }: { message: AiMessage }) {
  const user = useCurrentUser()
  const mine = message.role === 'user'
  const pending = message.id < 0

  return (
    <li className={cn('flex items-end gap-2', mine && 'flex-row-reverse')}>
      {mine ? (
        <Avatar name={user?.name ?? 'Me'} src={user?.avatar_url} size="sm" />
      ) : (
        <AssistantMark />
      )}
      <div className={cn('flex max-w-[min(42rem,85%)] flex-col', mine && 'items-end')}>
        <div
          className={cn(
            'rounded-2xl px-4 py-2.5 text-sm leading-relaxed shadow-card',
            mine
              ? 'rounded-br-md bg-primary text-white'
              : 'rounded-bl-md border border-border bg-surface text-foreground',
            pending && 'opacity-70',
          )}
        >
          <span className="sr-only">{mine ? 'You said:' : 'Assistant:'}</span>
          {mine ? (
            <p className="break-words whitespace-pre-wrap">{message.content}</p>
          ) : (
            <Markdown>{message.content}</Markdown>
          )}
        </div>
        <div className="mt-1 flex items-center gap-2 px-1 text-[11px] text-subtle">
          {pending ? 'Sending…' : message.created_at && formatTime(message.created_at)}
          {!mine && <CopyButton text={message.content} />}
        </div>
      </div>
    </li>
  )
}

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false)
  const copy = () =>
    void navigator.clipboard.writeText(text).then(() => {
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1500)
    })
  return (
    <button
      type="button"
      onClick={copy}
      className="inline-flex items-center gap-1 rounded p-0.5 hover:text-foreground"
      aria-label={copied ? 'Copied' : 'Copy answer'}
    >
      {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
    </button>
  )
}

/** "•••" while the assistant writes (Figma). */
export function TypingBubble() {
  return (
    <li className="flex items-end gap-2" aria-live="polite">
      <AssistantMark />
      <span className="sr-only">The assistant is writing…</span>
      <span
        aria-hidden
        className="flex gap-1 rounded-2xl rounded-bl-md border border-border bg-surface px-4 py-3 shadow-card"
      >
        {[0, 150, 300].map((delay) => (
          <span
            key={delay}
            className="size-1.5 animate-bounce rounded-full bg-muted motion-reduce:animate-none"
            style={{ animationDelay: `${delay}ms` }}
          />
        ))}
      </span>
    </li>
  )
}
