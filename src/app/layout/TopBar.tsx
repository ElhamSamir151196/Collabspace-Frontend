import { Bell, LogOut, Menu, Search, UserRound } from 'lucide-react'
import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, NavLink, useNavigate } from 'react-router'
import {
  Avatar,
  Button,
  DropdownMenu,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from '@/components/ui'
import { cn } from '@/lib/utils'
import { MobileNav } from './MobileNav'
import { adminNavigation, assistantNavigation, mainNavigation } from './navigation'
import type { LayoutUser } from './types'

export interface TopBarProps {
  /** null = nobody signed in (until Phase 2 wires the auth store). */
  user: LayoutUser | null
  /** Unread notifications; shows the red dot when > 0. */
  unreadNotifications?: number
  /** Unread chat messages; shown as a count on "Chats". */
  unreadChats?: number
  onSignOut?: () => void
}

export function TopBar({ user, unreadNotifications = 0, unreadChats = 0, onSignOut }: TopBarProps) {
  const [menuOpen, setMenuOpen] = useState(false)

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-surface/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-[1440px] items-center gap-3 px-4 md:px-6">
        <Button
          variant="ghost"
          size="icon"
          className="lg:hidden"
          aria-label="Open menu"
          onClick={() => setMenuOpen(true)}
        >
          <Menu />
        </Button>

        <Link to="/" className="text-lg font-semibold tracking-tight text-foreground">
          Collabspace
        </Link>

        <nav
          aria-label="Main"
          className="ms-6 hidden items-center gap-1 rounded-full bg-surface-muted p-1 lg:flex"
        >
          {mainNavigation.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                cn(
                  'rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors',
                  isActive ? 'bg-primary text-white' : 'text-foreground hover:bg-surface',
                )
              }
            >
              {item.label}
              {item.to === '/chats' && unreadChats > 0 && (
                <span className="ms-1.5 inline-flex min-w-4 justify-center rounded-full bg-danger px-1 text-[10px] leading-4 text-white">
                  {unreadChats > 99 ? '99+' : unreadChats}
                  <span className="sr-only"> unread</span>
                </span>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="ms-auto flex items-center gap-2">
          <SearchBox />

          <Button
            asChild
            variant="ghost"
            size="icon"
            aria-label={
              unreadNotifications > 0
                ? `Notifications, ${unreadNotifications} unread`
                : 'Notifications'
            }
          >
            <Link to="/notifications" className="relative">
              <Bell />
              {unreadNotifications > 0 && (
                <span className="absolute end-2 top-2 size-2 rounded-full bg-danger ring-2 ring-surface" />
              )}
            </Link>
          </Button>

          {user ? (
            <UserMenu user={user} onSignOut={onSignOut} />
          ) : (
            <Button asChild size="sm">
              <Link to="/login">Sign in</Link>
            </Button>
          )}
        </div>
      </div>

      <MobileNav open={menuOpen} onOpenChange={setMenuOpen} isAdmin={user?.isAdmin ?? false} />
    </header>
  )
}

/** Desktop: inline search box. Mobile: icon that opens the search page. Enter → /search?q=… */
function SearchBox() {
  const navigate = useNavigate()
  const [query, setQuery] = useState('')

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const q = query.trim()
    if (q) navigate(`/search?q=${encodeURIComponent(q)}`)
  }

  return (
    <>
      <form role="search" onSubmit={submit} className="relative hidden md:block">
        <label htmlFor="global-search" className="sr-only">
          Search
        </label>
        <Search
          aria-hidden
          className="pointer-events-none absolute inset-y-0 start-3 my-auto size-4 text-muted"
        />
        <input
          id="global-search"
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search"
          className="h-9 w-56 rounded-full bg-surface-muted ps-9 pe-3 text-sm placeholder:text-muted focus-visible:bg-surface focus-visible:ring-2 focus-visible:ring-primary/20 focus-visible:outline-none xl:w-64"
        />
      </form>
      <Button asChild variant="ghost" size="icon" className="md:hidden" aria-label="Search">
        <Link to="/search">
          <Search />
        </Link>
      </Button>
    </>
  )
}

function UserMenu({ user, onSignOut }: { user: LayoutUser; onSignOut?: () => void }) {
  const AssistantIcon = assistantNavigation.icon

  return (
    <DropdownMenu
      trigger={
        <button
          type="button"
          className="flex items-center gap-2 rounded-full py-1 ps-2 pe-1 hover:bg-surface-muted"
          aria-label={`Account menu for ${user.name}`}
        >
          <span className="hidden text-end leading-tight sm:block">
            <span className="block text-xs font-semibold">{user.name}</span>
            {user.job_title && (
              <span className="block text-[11px] text-muted">{user.job_title}</span>
            )}
          </span>
          <Avatar name={user.name} src={user.avatar_url} size="sm" />
        </button>
      }
    >
      <DropdownMenuLabel className="sm:hidden">{user.name}</DropdownMenuLabel>
      <DropdownMenuItem asChild>
        <Link to="/profile">
          <UserRound />
          Profile
        </Link>
      </DropdownMenuItem>
      <DropdownMenuItem asChild>
        <Link to={assistantNavigation.to}>
          <AssistantIcon />
          {assistantNavigation.label}
        </Link>
      </DropdownMenuItem>

      {user.isAdmin && (
        <>
          <DropdownMenuSeparator />
          <DropdownMenuLabel>Admin</DropdownMenuLabel>
          {adminNavigation.map((item) => (
            <DropdownMenuItem key={item.to} asChild>
              <Link to={item.to}>
                <item.icon />
                {item.label}
              </Link>
            </DropdownMenuItem>
          ))}
        </>
      )}

      <DropdownMenuSeparator />
      <DropdownMenuItem destructive icon={<LogOut />} onSelect={onSignOut}>
        Sign out
      </DropdownMenuItem>
    </DropdownMenu>
  )
}
