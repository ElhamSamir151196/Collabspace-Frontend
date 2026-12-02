import { toast } from 'sonner'

/** App-wide toasts. Wrapping the library keeps it swappable and the call sites short. */
export const notify = {
  success: (message: string) => toast.success(message),
  error: (message: string, description?: string) => toast.error(message, { description }),
  info: (message: string) => toast.info(message),
  warning: (message: string) => toast.warning(message),
  /** A neutral message with an optional button (e.g. a live notification with "Open"). */
  message: (
    title: string,
    options: { description?: string; action?: { label: string; onClick: () => void } } = {},
  ) => toast(title, { description: options.description, action: options.action }),
}
