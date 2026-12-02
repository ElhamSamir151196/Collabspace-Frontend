import { useOutletContext } from 'react-router'
import type { User } from '@/features/auth/types'
import type { UserReport } from './types'

export interface ProfileContext {
  user: User
  /** The signed-in user's own profile (settings and files tabs). */
  isMe: boolean
  /** Undefined while loading or when the viewer may not see it (403). */
  report: UserReport | undefined
}

export function useProfileContext(): ProfileContext {
  return useOutletContext<ProfileContext>()
}
