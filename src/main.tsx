import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { RouterProvider } from 'react-router/dom'
import { AppProviders } from '@/app/providers'
import { router } from '@/app/router'
import { endSession } from '@/features/auth/session'
import { useAuthStore } from '@/features/auth/store'
import { setUnauthorizedHandler } from '@/lib/api'
import { notify } from '@/lib/notify'
import '@/styles/index.css'

// A 401 from a protected endpoint: the token expired or was revoked (logout elsewhere,
// password reset, account deactivated). Drop the session and go to sign in, coming back here after.
setUnauthorizedHandler(() => {
  const wasSignedIn = useAuthStore.getState().status === 'authenticated'
  endSession()

  const { pathname, search } = window.location
  if (!pathname.startsWith('/login')) {
    void router.navigate(`/login?redirect=${encodeURIComponent(pathname + search)}`, {
      replace: true,
    })
  }
  // Several requests can fail at once; only the first one (still signed in) shows the toast.
  if (wasSignedIn) notify.info('Your session has expired. Please sign in again.')
})

const root = document.getElementById('root')
if (!root) throw new Error('Missing #root element in index.html')

createRoot(root).render(
  <StrictMode>
    <AppProviders>
      <RouterProvider router={router} />
    </AppProviders>
  </StrictMode>,
)
