import { GoogleOAuthProvider } from '@react-oauth/google'
import { Link, Outlet } from 'react-router'
import { env } from '@/lib/env'

/**
 * Frame of the sign in / sign up / password pages (Figma "Sign in" / "Sign up"):
 * brand at the top, one centered card. Google's script is only loaded on these pages.
 */
export function AuthLayout() {
  const content = (
    <div className="flex min-h-dvh flex-col">
      <header className="px-6 py-5 md:px-10">
        <Link to="/login" className="text-base font-semibold tracking-tight">
          Collabspace
        </Link>
      </header>
      <main className="flex flex-1 items-start justify-center px-4 pt-6 pb-12 md:items-center md:pt-0">
        <Outlet />
      </main>
    </div>
  )

  return env.VITE_GOOGLE_CLIENT_ID ? (
    <GoogleOAuthProvider clientId={env.VITE_GOOGLE_CLIENT_ID}>{content}</GoogleOAuthProvider>
  ) : (
    content
  )
}
