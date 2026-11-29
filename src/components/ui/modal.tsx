import { X } from 'lucide-react'
import { Dialog } from 'radix-ui'
import { useRef } from 'react'
import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'
import { useDialogFocus } from './use-dialog-focus'

const WIDTHS = {
  sm: 'max-w-sm',
  md: 'max-w-lg',
  lg: 'max-w-2xl',
  xl: 'max-w-4xl',
} as const

export interface ModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: ReactNode
  /** Read by screen readers with the title. */
  description?: ReactNode
  /** Buttons row at the bottom (Cancel / Save). */
  footer?: ReactNode
  size?: keyof typeof WIDTHS
  children?: ReactNode
  className?: string
}

/**
 * Accessible dialog: focus moves to the first field and is trapped inside, Esc and the
 * overlay close it, focus returns to the opener, and the page behind can't scroll.
 */
export function Modal({
  open,
  onOpenChange,
  title,
  description,
  footer,
  size = 'md',
  children,
  className,
}: ModalProps) {
  const bodyRef = useRef<HTMLDivElement>(null)
  const focus = useDialogFocus(open, bodyRef)

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-secondary/40" />
        <Dialog.Content
          className={cn(
            'fixed top-1/2 left-1/2 z-50 flex max-h-[90dvh] w-[calc(100%-2rem)] -translate-x-1/2 -translate-y-1/2 flex-col rounded-card bg-surface shadow-xl focus:outline-none',
            WIDTHS[size],
            className,
          )}
          // Without a description Radix warns; this tells it there is none on purpose.
          {...(description ? {} : { 'aria-describedby': undefined })}
          onOpenAutoFocus={focus.onOpenAutoFocus}
          onCloseAutoFocus={focus.onCloseAutoFocus}
          onEscapeKeyDown={keepOpenForPopups}
        >
          <header className="flex items-start justify-between gap-4 border-b border-border px-5 py-4">
            <div>
              <Dialog.Title className="text-lg font-semibold">{title}</Dialog.Title>
              {description && (
                <Dialog.Description className="mt-1 text-sm text-muted">
                  {description}
                </Dialog.Description>
              )}
            </div>
            <Dialog.Close
              className="rounded-lg p-1 text-muted hover:bg-surface-muted hover:text-foreground"
              aria-label="Close"
            >
              <X className="size-5" />
            </Dialog.Close>
          </header>

          <div ref={bodyRef} className="overflow-y-auto px-5 py-4">
            {children}
          </div>

          {footer && (
            <footer className="flex justify-end gap-2 border-t border-border px-5 py-3">
              {footer}
            </footer>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

/**
 * Radix handles Esc on the whole document before a field sees it. When Esc comes from a
 * field with an open suggestion list (a combobox with aria-expanded="true"), let the field
 * close its list first instead of closing the dialog and losing what was typed.
 */
function keepOpenForPopups(event: KeyboardEvent) {
  const target = event.target
  if (target instanceof HTMLElement && target.closest('[aria-expanded="true"]')) {
    event.preventDefault()
  }
}

export interface DrawerProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: ReactNode
  side?: 'start' | 'end'
  children: ReactNode
}

/** Side panel on top of the page (mobile navigation). Same keyboard behavior as Modal. */
export function Drawer({ open, onOpenChange, title, side = 'start', children }: DrawerProps) {
  const focus = useDialogFocus(open)

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-secondary/40" />
        <Dialog.Content
          aria-describedby={undefined}
          onCloseAutoFocus={focus.onCloseAutoFocus}
          className={cn(
            'fixed inset-y-0 z-50 flex w-72 max-w-[85vw] flex-col bg-surface shadow-xl focus:outline-none',
            side === 'start' ? 'start-0' : 'end-0',
          )}
        >
          <header className="flex items-center justify-between border-b border-border px-4 py-3">
            <Dialog.Title className="text-base font-semibold">{title}</Dialog.Title>
            <Dialog.Close
              className="rounded-lg p-1 text-muted hover:bg-surface-muted hover:text-foreground"
              aria-label="Close"
            >
              <X className="size-5" />
            </Dialog.Close>
          </header>
          <div className="flex-1 overflow-y-auto p-3">{children}</div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
