import { MessageSquarePlus, Search, X } from 'lucide-react'
import { useState } from 'react'
import { NavLink } from 'react-router'
import { Avatar, Button, EmptyState, ErrorState, Skeleton } from '@/components/ui'
import { useIsOnline } from '@/features/realtime/presence'
import { formatDay, formatTime } from '@/lib/format'
import { cn } from '@/lib/utils'
import { useConversations } from '../hooks'
import type { Conversation } from '../types'

export type ChatSection = 'inbox' | 'projects'

/**
 * Left panel (Figma "Chats"): Inbox (1:1 chats) and Project Chats (each project's
 * public channel and team channels, grouped by project), with a name filter.
 */
export function ChatList({
  section,
  onSectionChange,
  onNewChat,
}: {
  section: ChatSection
  onSectionChange: (section: ChatSection) => void
  onNewChat: () => void
}) {
  const conversations = useConversations()
  const [searching, setSearching] = useState(false)
  const [query, setQuery] = useState('')

  const items = (conversations.data?.items ?? []).filter((chat) => {
    if (!query.trim()) return true
    const haystack = `${chat.name ?? ''} ${chat.project?.name ?? ''}`.toLowerCase()
    return haystack.includes(query.trim().toLowerCase())
  })
  const direct = items.filter((chat) => chat.type.value === 'direct')
  const channels = items.filter((chat) => chat.type.value !== 'direct')
  const unreadIn = (list: Conversation[]) =>
    list.reduce((sum, chat) => sum + (chat.unread_count ?? 0), 0)

  return (
    <div className="flex h-full flex-col">
      <header className="flex items-center justify-between gap-2 px-4 pt-4">
        {searching ? (
          <div className="flex flex-1 items-center gap-2 rounded-full bg-surface-muted px-3">
            <Search className="size-4 text-muted" aria-hidden />
            <label htmlFor="chat-filter" className="sr-only">
              Filter chats
            </label>
            <input
              id="chat-filter"
              // Focus the box as soon as it appears (the filter button was just pressed).
              ref={(element) => element?.focus()}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onKeyDown={(event) => event.key === 'Escape' && (setQuery(''), setSearching(false))}
              placeholder="Filter chats"
              className="h-9 flex-1 bg-transparent text-sm focus:outline-none"
            />
            <button
              type="button"
              onClick={() => (setQuery(''), setSearching(false))}
              aria-label="Close filter"
              className="text-muted hover:text-foreground"
            >
              <X className="size-4" />
            </button>
          </div>
        ) : (
          <>
            <h1 className="text-2xl font-semibold">Chats</h1>
            <div className="flex items-center gap-1">
              <Button
                variant="ghost"
                size="icon"
                aria-label="Filter chats"
                onClick={() => setSearching(true)}
              >
                <Search />
              </Button>
              <Button variant="ghost" size="icon" aria-label="New chat" onClick={onNewChat}>
                <MessageSquarePlus />
              </Button>
            </div>
          </>
        )}
      </header>

      <div
        role="tablist"
        aria-label="Chat sections"
        className="mx-4 mt-3 grid grid-cols-2 rounded-lg bg-surface-muted p-1 text-sm"
      >
        {(
          [
            ['inbox', 'Inbox', unreadIn(direct)],
            ['projects', 'Project Chats', unreadIn(channels)],
          ] as const
        ).map(([value, label, unread]) => (
          <button
            key={value}
            type="button"
            role="tab"
            aria-selected={section === value}
            onClick={() => onSectionChange(value)}
            className={cn(
              'flex items-center justify-center gap-1.5 rounded-md py-1.5 font-medium transition-colors',
              section === value ? 'bg-surface shadow-card' : 'text-muted hover:text-foreground',
            )}
          >
            {label}
            {unread > 0 && (
              <span className="rounded-full bg-danger px-1.5 text-[10px] leading-4 text-white">
                {unread}
              </span>
            )}
          </button>
        ))}
      </div>

      <div role="tabpanel" className="mt-3 min-h-0 flex-1 overflow-y-auto px-2 pb-4">
        {conversations.error && !conversations.data ? (
          <ErrorState error={conversations.error} onRetry={() => void conversations.refetch()} />
        ) : !conversations.data ? (
          <div className="space-y-2 px-2">
            {Array.from({ length: 6 }, (_, index) => (
              <Skeleton key={index} className="h-14 w-full" />
            ))}
          </div>
        ) : section === 'inbox' ? (
          direct.length === 0 ? (
            <EmptyState
              title={query ? 'No chats match' : 'No direct chats yet'}
              description={query ? undefined : 'Start one with the + button.'}
              action={
                !query && (
                  <Button size="sm" variant="secondary" onClick={onNewChat}>
                    New chat
                  </Button>
                )
              }
            />
          ) : (
            <ul className="flex flex-col gap-1">
              {direct.map((chat) => (
                <DirectItem key={chat.id} chat={chat} />
              ))}
            </ul>
          )
        ) : channels.length === 0 ? (
          <EmptyState title={query ? 'No channels match' : 'No project channels'} />
        ) : (
          <ProjectGroups channels={channels} />
        )}
      </div>
    </div>
  )
}

function itemClass({ isActive }: { isActive: boolean }) {
  return cn(
    'flex gap-3 rounded-lg px-2 py-2.5 transition-colors',
    isActive ? 'bg-surface-muted' : 'hover:bg-surface-muted/60',
  )
}

/** Last message text; a message with only files has no text. */
function preview(chat: Conversation): string {
  if (!chat.last_message) return 'No messages yet'
  return chat.last_message.body ?? 'Sent a file'
}

function lastTime(chat: Conversation): string | null {
  const at = chat.last_message?.created_at ?? chat.last_message_at
  if (!at) return null
  const day = formatDay(at)
  return day === 'Today' ? formatTime(at) : day
}

function DirectItem({ chat }: { chat: Conversation }) {
  const online = useIsOnline(chat.with?.id)
  const name = chat.with?.name ?? chat.name ?? 'Unknown'
  const unread = chat.unread_count ?? 0

  return (
    <li>
      <NavLink to={`/chats/${chat.id}`} className={itemClass}>
        <Avatar name={name} src={chat.with?.avatar_url} size="md" online={online} />
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline justify-between gap-2">
            <p className={cn('truncate text-sm', unread > 0 ? 'font-semibold' : 'font-medium')}>
              {name}
            </p>
            <span className="shrink-0 text-[10px] text-subtle">{lastTime(chat)}</span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <p className="truncate text-xs text-muted">{preview(chat)}</p>
            {unread > 0 && (
              <span className="shrink-0 rounded-full bg-primary px-1.5 text-[10px] leading-4 text-white">
                {unread}
                <span className="sr-only"> unread</span>
              </span>
            )}
          </div>
        </div>
      </NavLink>
    </li>
  )
}

/** Channels grouped by project, the project with the latest activity first. */
function ProjectGroups({ channels }: { channels: Conversation[] }) {
  const groups = new Map<string, { name: string; chats: Conversation[] }>()
  for (const chat of channels) {
    const key = chat.project?.slug ?? 'other'
    const group = groups.get(key) ?? { name: chat.project?.name ?? 'Other', chats: [] }
    group.chats.push(chat)
    groups.set(key, group)
  }

  return (
    <div className="flex flex-col gap-3">
      {[...groups.entries()].map(([key, group]) => (
        <section key={key} aria-label={group.name} className="rounded-lg bg-surface-muted/50 p-1">
          <h2 className="px-2 pt-1.5 text-base font-semibold">{group.name}</h2>
          <ul>
            {group.chats.map((chat) => {
              const unread = chat.unread_count ?? 0
              return (
                <li key={chat.id}>
                  <NavLink to={`/chats/${chat.id}?section=projects`} className={itemClass}>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <p
                          className={cn(
                            'truncate text-sm',
                            unread > 0 ? 'font-semibold' : 'font-medium',
                          )}
                        >
                          {chat.name}
                        </p>
                        <span className="shrink-0 text-[10px] text-subtle">{lastTime(chat)}</span>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <p className="flex min-w-0 items-center gap-1 truncate text-xs text-muted">
                          {chat.last_message?.author && (
                            <Avatar
                              name={chat.last_message.author.name}
                              src={chat.last_message.author.avatar_url}
                              size="xs"
                              className="scale-75"
                            />
                          )}
                          <span className="truncate">{preview(chat)}</span>
                        </p>
                        {unread > 0 && (
                          <span className="shrink-0 rounded-full bg-primary px-1.5 text-[10px] leading-4 text-white">
                            {unread}
                            <span className="sr-only"> unread</span>
                          </span>
                        )}
                      </div>
                    </div>
                  </NavLink>
                </li>
              )
            })}
          </ul>
        </section>
      ))}
    </div>
  )
}
