import { LogOut, Menu, Search, UserRound } from 'lucide-react'
import { useState } from 'react'
import { Link, NavLink } from 'react-router'
import {
  Avatar,
  Button,
  DropdownMenu,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from '@/components/ui'
import { NotificationBell } from '@/features/notifications/components/NotificationBell'
import { GlobalSearchBox } from '@/features/search/components/GlobalSearchBox'
import { cn } from '@/lib/utils'
import { MobileNav } from './MobileNav'
import { adminNavigation, assistantNavigation, mainNavigation } from './navigation'
import type { LayoutUser } from './types'

export interface TopBarProps {
  /** null = nobody signed in (until Phase 2 wires the auth store). */
  user: LayoutUser | null
  /** Unread chat messages; shown as a count on "Chats". */
  unreadChats?: number
  onSignOut?: () => void
}

export function TopBar({ user, unreadChats = 0, onSignOut }: TopBarProps) {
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

          {/* Signed-in only: the bell loads the user's notifications. */}
          {user && <NotificationBell />}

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

/** Desktop: the global search box. Mobile: an icon that opens the search page. */
function SearchBox() {
  return (
    <>
      <GlobalSearchBox />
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
