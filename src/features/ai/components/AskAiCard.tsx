import { Bot, SendHorizonal, Sparkles } from 'lucide-react'
import { useState } from 'react'
import type { FormEvent, KeyboardEvent } from 'react'
import { Link } from 'react-router'
import { Alert, Button, Card, CardHeader, Skeleton } from '@/components/ui'
import { Markdown } from '@/components/ui/markdown'
import { toApiError } from '@/lib/api/errors'
import { cn } from '@/lib/utils'
import { useAiStatus, useAskAi } from '../hooks'

const MAX_LENGTH = 2000

export interface AskAiCardProps {
  /** Ask about one project (the dashboard's project filter), or the whole workspace. */
  projectId?: number
  className?: string
}

/**
 * "Ask AI" box: one question, one answer (POST /ai/ask, nothing is stored).
 * For a conversation that is kept, the user opens the AI Assistant.
 */
export function AskAiCard({ projectId, className }: AskAiCardProps) {
  const status = useAiStatus()
  const ask = useAskAi()
  const [question, setQuestion] = useState('')
  const [asked, setAsked] = useState('')

  const submit = (event?: FormEvent) => {
    event?.preventDefault()
    const text = question.trim()
    if (!text || ask.isPending) return
    setAsked(text)
    ask.mutate({ question: text, project_id: projectId }, { onSuccess: () => setQuestion('') })
  }

  // Enter sends, Shift+Enter adds a new line.
  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey) submit(event)
  }

  const header = (
    <CardHeader
      title="Ask AI"
      action={
        <Link to="/ai" className="text-xs font-medium text-primary hover:underline">
          Open assistant
        </Link>
      }
    />
  )

  if (status.isPending) {
    return (
      <Card className={className}>
        {header}
        <Skeleton className="h-24 w-full" />
      </Card>
    )
  }

  if (!status.data?.enabled) {
    return (
      <Card className={className}>
        <CardHeader title="Ask AI" />
        <div className="flex flex-col items-center gap-2 py-6 text-center">
          <Bot className="size-8 text-subtle" aria-hidden />
          <p className="text-sm text-muted">
            The AI assistant is turned off by your administrator.
          </p>
        </div>
      </Card>
    )
  }

  const error = ask.error ? toApiError(ask.error) : null
  const errorMessage =
    error?.status === 503
      ? 'The AI assistant is not available right now. Please try again later.'
      : error?.status === 429 && error.retryAfter
        ? `Too many questions. Try again in ${error.retryAfter} seconds.`
        : error?.message

  return (
    <Card
      className={cn('flex flex-col bg-gradient-to-b from-primary-soft/60 to-surface', className)}
    >
      {header}

      <div
        className="flex max-h-80 min-h-28 flex-1 flex-col gap-3 overflow-y-auto"
        aria-live="polite"
      >
        {!asked && (
          <div className="flex flex-1 flex-col items-center justify-center gap-2 text-center">
            <span className="rounded-full bg-surface p-2.5 text-primary shadow-card" aria-hidden>
              <Bot className="size-6" />
            </span>
            <p className="text-sm text-muted">
              Ask me anything about your projects, tasks and teams.
            </p>
          </div>
        )}
        {asked && (
          <p className="self-end rounded-xl rounded-br-sm bg-primary px-3 py-2 text-sm text-white">
            {asked}
          </p>
        )}
        {ask.isPending && (
          <div className="space-y-2" role="status" aria-label="The AI is answering">
            <Skeleton className="h-3 w-5/6" />
            <Skeleton className="h-3 w-2/3" />
          </div>
        )}
        {ask.isSuccess && (
          <div className="flex gap-2">
            <Sparkles className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
            <Markdown className="min-w-0">{ask.data.data.answer}</Markdown>
          </div>
        )}
        {errorMessage && <Alert tone="danger">{errorMessage}</Alert>}
      </div>

      <form onSubmit={submit} className="mt-3 rounded-xl border border-border bg-surface p-2">
        <label htmlFor="ask-ai-question" className="sr-only">
          Your question
        </label>
        <textarea
          id="ask-ai-question"
          rows={2}
          maxLength={MAX_LENGTH}
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
          onKeyDown={onKeyDown}
          placeholder="ask me anything about..."
          className="w-full resize-none bg-transparent px-1 text-sm placeholder:text-subtle focus:outline-none"
        />
        <div className="flex justify-end">
          <Button type="submit" size="sm" loading={ask.isPending} disabled={!question.trim()}>
            Ask <SendHorizonal />
          </Button>
        </div>
      </form>
    </Card>
  )
}
