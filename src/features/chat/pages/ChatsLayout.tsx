import { MessagesSquare } from 'lucide-react'
import { useState } from 'react'
import { Outlet, useParams } from 'react-router'
import { useUrlParams } from '@/lib/url-state'
import { cn } from '@/lib/utils'
import { ChatList } from '../components/ChatList'
import type { ChatSection } from '../components/ChatList'
import { NewChatModal } from '../components/NewChatModal'

/**
 * /chats and /chats/:id — the list on the left, the open chat on the right.
 * On small screens only one is shown at a time (the chat has a back button).
 */
export function ChatsLayout() {
  const { id } = useParams()
  const { params, set } = useUrlParams()
  const section: ChatSection = params.get('section') === 'projects' ? 'projects' : 'inbox'
  const [newChat, setNewChat] = useState(false)

  return (
    <div className="grid h-[calc(100dvh-8.5rem)] min-h-[28rem] gap-4 md:grid-cols-[20rem_1fr]">
      <aside
        className={cn(
          'min-h-0 overflow-hidden rounded-card border border-border/60 bg-surface shadow-card',
          id && 'hidden md:block',
        )}
      >
        <ChatList
          section={section}
          onSectionChange={(next) => set('section', next === 'inbox' ? undefined : next)}
          onNewChat={() => setNewChat(true)}
        />
      </aside>

      <section className={cn('min-h-0', !id && 'hidden md:block')}>
        {id ? (
          <Outlet />
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-2 rounded-card border border-dashed border-border text-muted">
            <MessagesSquare className="size-8" aria-hidden />
            <p className="text-lg">Select Chat</p>
          </div>
        )}
      </section>

      <NewChatModal open={newChat} onOpenChange={setNewChat} />
    </div>
  )
}
