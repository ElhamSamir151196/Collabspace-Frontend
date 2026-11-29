import type { ReactNode } from 'react'

export interface AuthCardProps {
  title: string
  subtitle?: ReactNode
  children: ReactNode
  /** Under the card body, e.g. "Don't have an account yet? Sign Up". */
  footer?: ReactNode
}

export function AuthCard({ title, subtitle, children, footer }: AuthCardProps) {
  return (
    <section className="w-full max-w-md rounded-2xl bg-surface p-6 shadow-[0_4px_24px_rgb(16_24_40/0.08)] sm:p-8">
      <header className="mb-6 text-center">
        <h1 className="text-2xl font-semibold">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-muted">{subtitle}</p>}
      </header>
      {children}
      {footer && <p className="mt-6 text-center text-sm text-muted">{footer}</p>}
    </section>
  )
}

/** "──── OR ────" between the Google button and the email form. */
export function OrDivider() {
  return (
    <div className="my-5 flex items-center gap-3 text-xs text-muted" aria-hidden>
      <span className="h-px flex-1 bg-border" />
      OR
      <span className="h-px flex-1 bg-border" />
    </div>
  )
}
