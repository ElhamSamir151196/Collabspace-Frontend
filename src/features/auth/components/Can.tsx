import type { ReactNode } from 'react'
import { useAuthStore } from '../store'
import type { PermissionName, RoleName } from '../types'

export interface CanProps {
  /** Shown when the user has this permission... */
  permission?: PermissionName
  /** ...and / or one of these roles. */
  role?: RoleName | RoleName[]
  /** Shown otherwise (e.g. a disabled button). Nothing by default. */
  fallback?: ReactNode
  children: ReactNode
}

/**
 * Hides UI the user can't use. Only a convenience: the API is the real guard and
 * answers 403, which the API client turns into a "You don't have permission" toast.
 */
export function Can({ permission, role, fallback = null, children }: CanProps) {
  const allowed = useAuthStore((state) => {
    const roles = role === undefined ? null : Array.isArray(role) ? role : [role]
    const roleOk =
      roles === null || (state.user?.role ? roles.includes(state.user.role.value) : false)
    const permissionOk = permission === undefined || state.permissions.includes(permission)
    return roleOk && permissionOk
  })

  return <>{allowed ? children : fallback}</>
}
