import { MessageSquareOff, Sparkles } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { Button, Card, EmptyState, ErrorState, PageLoader } from '@/components/ui'
import { toApiError } from '@/lib/api/errors'
import { AiComposer } from '../components/AiComposer'
import { AiMessageBubble, TypingBubble } from '../components/AiMessageBubble'
import { useAiConversation, useSendAiMessage, useStartAiConversation } from '../hooks'
import type { AiMessage } from '../types'

const SUGGESTIONS = [
  'What should I focus on today?',
  'Which tasks are overdue?',
  'Summarize the progress of my projects.',
  'What meetings do I have this week?',
]

/** A failed send puts the text back in a fresh composer (new key = new initial text). */
function useComposerRestore() {
  const [state, setState] = useState({ key: 0, text: '' })
  return {
    composerKey: state.key,
    restore: state.text,
    giveBack: (text: string) => setState((current) => ({ key: current.key + 1, text })),
  }
}

/** Keeps the newest message in view: scrolls whenever `key` (messages + typing) changes. */
function useScrollToEnd(key: string) {
  const end = useRef<HTMLDivElement>(null)
  const shown = useRef('')
  useEffect(() => {
    if (shown.current === key) return
    shown.current = key
    end.current?.scrollIntoView({ block: 'end', behavior: 'smooth' })
  }, [key])
  return end
}

function MessageList({ messages, typing }: { messages: AiMessage[]; typing: boolean }) {
  const end = useScrollToEnd(`${messages.length}-${typing}`)
  return (
    <div className="min-h-0 flex-1 overflow-y-auto pe-1">
      <ol className="space-y-5 py-2" aria-label="Messages" aria-live="polite">
        {messages.map((message) => (
          <AiMessageBubble key={message.id} message={message} />
        ))}
        {typing && <TypingBubble />}
      </ol>
      <div ref={end} />
    </div>
  )
}

/** /ai — "Hi There 👋": the first question creates the chat, then opens it. */
export function AiNewChatPage() {
  const navigate = useNavigate()
  const start = useStartAiConversation()
  const { composerKey, restore, giveBack } = useComposerRestore()
  const [question, setQuestion] = useState<string | null>(null)

  const send = (text: string) => {
    setQuestion(text)
    start.mutate(text, {
      onSuccess: ({ data }) => void navigate(`/ai/${data.id}`),
      onError: () => {
        setQuestion(null)
        giveBack(text)
      },
    })
  }

  return (
    <>
      {question ? (
        <MessageList
          typing
          messages={[{ id: -1, role: 'user', content: question, model: null, created_at: null }]}
        />
      ) : (
        <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-6 overflow-y-auto py-6 text-center">
          <span className="inline-flex size-12 items-center justify-center rounded-xl border-2 border-primary text-primary">
            <Sparkles className="size-6" aria-hidden />
          </span>
          <div>
            <h2 className="text-2xl font-semibold">Hi There 👋</h2>
            <p className="mt-1 text-sm text-muted">Start chatting with Collabspace</p>
          </div>
          <ul className="flex max-w-xl flex-wrap justify-center gap-2" aria-label="Suggestions">
            {SUGGESTIONS.map((suggestion) => (
              <li key={suggestion}>
                <button
                  type="button"
                  onClick={() => send(suggestion)}
                  className="rounded-full border border-border bg-surface px-3 py-1.5 text-xs text-muted hover:border-primary hover:text-primary"
                >
                  {suggestion}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
      <div className="pt-3">
        <AiComposer key={composerKey} restore={restore} onSend={send} pending={start.isPending} />
      </div>
    </>
  )
}

/** /ai/:id — Figma "Ask AI / chat". */
export function AiChatPage() {
  const { id } = useParams()
  const chatId = Number(id) || 0
  const chat = useAiConversation(chatId)
  const send = useSendAiMessage(chatId)
  const { composerKey, restore, giveBack } = useComposerRestore()

  if (chat.error && !chat.data) {
    return (
      <Card>
        {toApiError(chat.error).status === 404 ? (
          <EmptyState
            icon={<MessageSquareOff />}
            title="Chat not found"
            description="It may have been deleted."
            action={
              <Button asChild variant="secondary">
                <Link to="/ai">New chat</Link>
              </Button>
            }
          />
        ) : (
          <ErrorState error={chat.error} onRetry={() => void chat.refetch()} />
        )}
      </Card>
    )
  }
  if (!chat.data) return <PageLoader />

  return (
    <>
      <h2 className="mb-2 truncate text-sm font-medium text-muted">{chat.data.title}</h2>
      <MessageList messages={chat.data.messages ?? []} typing={send.isPending} />
      <div className="pt-3">
        <AiComposer
          key={composerKey}
          restore={restore}
          pending={send.isPending}
          placeholder="Message to Collabspace AI…"
          onSend={(text) => send.mutate(text, { onError: () => giveBack(text) })}
        />
      </div>
    </>
  )
}
