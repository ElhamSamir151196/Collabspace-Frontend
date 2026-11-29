import { Tabs as TabsPrimitive } from 'radix-ui'
import type { ComponentProps } from 'react'
import { NavLink } from 'react-router'
import { cn } from '@/lib/utils'

/**
 * Underlined tabs (project page: Overview / Tasks / Teams / Files).
 * Arrow keys switch tabs. For tabs that change the URL, use `TabLinks` instead.
 */
export const Tabs = TabsPrimitive.Root

// The grey line is drawn as an inset shadow (not a border) so the active underline can sit on it
// without a negative margin, which would make the scrollable row grow a vertical scrollbar.
const tabListClasses =
  'flex gap-1 overflow-x-auto [scrollbar-width:none] shadow-[inset_0_-1px_0_var(--color-border)]'

export function TabsList({ className, ...props }: ComponentProps<typeof TabsPrimitive.List>) {
  return <TabsPrimitive.List className={cn(tabListClasses, className)} {...props} />
}

export const tabTriggerClasses =
  'border-b-2 border-transparent px-3 py-2 text-sm font-medium whitespace-nowrap text-muted transition-colors hover:text-foreground'

export function TabsTrigger({ className, ...props }: ComponentProps<typeof TabsPrimitive.Trigger>) {
  return (
    <TabsPrimitive.Trigger
      className={cn(
        tabTriggerClasses,
        'data-[state=active]:border-primary data-[state=active]:text-primary',
        className,
      )}
      {...props}
    />
  )
}

export function TabsContent({ className, ...props }: ComponentProps<typeof TabsPrimitive.Content>) {
  return <TabsPrimitive.Content className={cn('pt-4 focus:outline-none', className)} {...props} />
}

export interface TabLink {
  to: string
  label: string
  /** Match the path exactly (for the index tab, e.g. "Overview"). */
  end?: boolean
}

/** Same look as TabsTrigger, but each tab is a route, so the URL can be shared and reloaded. */
export function TabLinks({
  tabs,
  label,
  className,
}: {
  tabs: TabLink[]
  label: string
  className?: string
}) {
  return (
    <nav aria-label={label} className={cn(tabListClasses, className)}>
      {tabs.map((tab) => (
        <NavLink
          key={tab.to}
          to={tab.to}
          end={tab.end}
          className={({ isActive }) =>
            cn(tabTriggerClasses, isActive && 'border-primary text-primary')
          }
        >
          {tab.label}
        </NavLink>
      ))}
    </nav>
  )
}
