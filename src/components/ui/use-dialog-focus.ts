import { useLayoutEffect, useRef } from 'react'
import type { RefObject } from 'react'

const FIRST_FIELD = '[data-autofocus], input:not([type=hidden]), select, textarea'

/**
 * Focus handling for dialogs opened from any button (not a Radix `Dialog.Trigger`):
 * - on open, focus the first form field in `bodyRef` (instead of the close button);
 * - on close, give focus back to the element that opened the dialog.
 */
export function useDialogFocus(open: boolean, bodyRef?: RefObject<HTMLElement | null>) {
  const openerRef = useRef<HTMLElement | null>(null)

  // Layout effects run before Radix moves focus into the dialog (in a passive effect),
  // so the focused element here is still the opener.
  useLayoutEffect(() => {
    if (open && document.activeElement instanceof HTMLElement) {
      openerRef.current = document.activeElement
    }
  }, [open])

  return {
    onOpenAutoFocus(event: Event) {
      const field = bodyRef?.current?.querySelector<HTMLElement>(FIRST_FIELD)
      if (field) {
        event.preventDefault()
        field.focus()
      }
    },
    onCloseAutoFocus(event: Event) {
      const opener = openerRef.current
      if (opener?.isConnected) {
        event.preventDefault()
        opener.focus()
      }
      openerRef.current = null
    },
  }
}
