import { Bot, History } from 'lucide-react'
import { useState } from 'react'
import { Outlet } from 'react-router'
import { Button, Card, Drawer, EmptyState, PageLoader } from '@/components/ui'
import { AiChatList } from '../components/AiChatList'
import { useAiStatus } from '../hooks'

/**
 * /ai — "Collabspace AI" (Figma "Ask AI"): saved chats on the side (a drawer on phones),
 * the open chat (or a new one) in the middle.
 */
export function AiLayout() {
  const status = useAiStatus()
  const [historyOpen, setHistoryOpen] = useState(false)

  return (
    <div className="flex h-[calc(100dvh-7rem)] min-h-[28rem] gap-6">
      <aside className="hidden w-64 shrink-0 flex-col lg:flex" aria-label="AI chats">
        <AiChatList />
      </aside>

      <section className="flex min-w-0 flex-1 flex-col">
        <header className="mb-4 flex items-center justify-between gap-2">
          <h1 className="text-2xl font-semibold">Collabspace AI</h1>
          <Button
            variant="secondary"
            size="sm"
            className="lg:hidden"
            onClick={() => setHistoryOpen(true)}
          >
            <History /> Chats
          </Button>
        </header>

        {status.isPending ? (
          <PageLoader />
        ) : status.data && !status.data.enabled ? (
          <Card>
            <EmptyState
              icon={<Bot />}
              title="The AI assistant is turned off"
              description="An admin can turn it on in AI settings."
            />
          </Card>
        ) : (
          <Outlet />
        )}
      </section>

      <Drawer open={historyOpen} onOpenChange={setHistoryOpen} title="AI chats">
        <div className="flex min-h-0 flex-1 flex-col p-4">
          <AiChatList onNavigate={() => setHistoryOpen(false)} />
        </div>
      </Drawer>
    </div>
  )
}
