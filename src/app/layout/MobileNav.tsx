import { NavLink } from 'react-router'
import { Drawer } from '@/components/ui'
import { cn } from '@/lib/utils'
import { adminNavigation, assistantNavigation, mainNavigation } from './navigation'
import type { NavItem } from './navigation'

interface MobileNavProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  isAdmin: boolean
}

/** Navigation drawer for screens narrower than `lg`, where the pill nav doesn't fit. */
export function MobileNav({ open, onOpenChange, isAdmin }: MobileNavProps) {
  const close = () => onOpenChange(false)

  return (
    <Drawer open={open} onOpenChange={onOpenChange} title="Collabspace">
      <nav aria-label="Mobile" className="flex flex-col gap-4">
        <NavGroup items={[...mainNavigation, assistantNavigation]} onNavigate={close} />
        {isAdmin && <NavGroup title="Admin" items={adminNavigation} onNavigate={close} />}
      </nav>
    </Drawer>
  )
}

function NavGroup({
  title,
  items,
  onNavigate,
}: {
  title?: string
  items: NavItem[]
  onNavigate: () => void
}) {
  return (
    <div>
      {title && <p className="mb-1 px-3 text-xs font-medium text-muted">{title}</p>}
      <ul className="flex flex-col gap-0.5">
        {items.map((item) => (
          <li key={item.to}>
            <NavLink
              to={item.to}
              end={item.end}
              onClick={onNavigate}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
                  isActive
                    ? 'bg-primary-soft text-primary'
                    : 'text-foreground hover:bg-surface-muted',
                )
              }
            >
              <item.icon className="size-4" aria-hidden />
              {item.label}
            </NavLink>
          </li>
        ))}
      </ul>
    </div>
  )
}
