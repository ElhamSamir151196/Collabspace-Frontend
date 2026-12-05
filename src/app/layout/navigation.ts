import {
  Activity,
  Bot,
  CalendarDays,
  FolderKanban,
  LayoutDashboard,
  ListChecks,
  MessagesSquare,
  PieChart,
  Settings2,
  Users,
  UsersRound,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

export interface NavItem {
  label: string
  to: string
  icon: LucideIcon
  /** Match the path exactly (only the dashboard, so "/" isn't active everywhere). */
  end?: boolean
}

/** Main navigation, in the Figma order. */
export const mainNavigation: NavItem[] = [
  { label: 'Dashboard', to: '/', icon: LayoutDashboard, end: true },
  { label: 'Projects', to: '/projects', icon: FolderKanban },
  { label: 'Tasks', to: '/tasks', icon: ListChecks },
  { label: 'Chats', to: '/chats', icon: MessagesSquare },
  { label: 'Meetings', to: '/meetings', icon: CalendarDays },
  { label: 'Reports', to: '/reports', icon: PieChart },
]

export const assistantNavigation: NavItem = { label: 'AI Assistant', to: '/ai', icon: Bot }

/** Admin pages (shown to admins only, from Phase 2). */
export const adminNavigation: NavItem[] = [
  { label: 'Users', to: '/admin/users', icon: Users },
  { label: 'Teams', to: '/admin/teams', icon: UsersRound },
  { label: 'Activity log', to: '/admin/activity-log', icon: Activity },
  { label: 'AI settings', to: '/admin/ai-settings', icon: Settings2 },
]
