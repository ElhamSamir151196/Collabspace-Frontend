import { useMutation } from '@tanstack/react-query'
import { authApi } from './api'
import { deviceName, signOut, startSession } from './session'
import { useAuthStore } from './store'
import type {
  ForgotPasswordBody,
  LoginBody,
  PermissionName,
  RegisterBody,
  ResetPasswordBody,
  RoleName,
} from './types'

// ---------------------------------------------------------------------------
// Mutations
// ---------------------------------------------------------------------------

export function useLogin() {
  return useMutation({
    mutationFn: (body: Omit<LoginBody, 'device_name'>) =>
      authApi.login({ ...body, device_name: deviceName() }),
    onSuccess: ({ data }) => startSession(data),
  })
}

export function useRegister() {
  return useMutation({
    mutationFn: (body: Omit<RegisterBody, 'device_name'>) =>
      authApi.register({ ...body, device_name: deviceName() }),
    onSuccess: ({ data }) => startSession(data),
  })
}

export function useGoogleSignIn() {
  return useMutation({
    mutationFn: ({ accessToken, remember }: { accessToken: string; remember?: boolean }) =>
      authApi.google({ access_token: accessToken, remember, device_name: deviceName() }),
    onSuccess: ({ data }) => startSession(data),
  })
}

export function useForgotPassword() {
  return useMutation({ mutationFn: (body: ForgotPasswordBody) => authApi.forgotPassword(body) })
}

export function useResetPassword() {
  return useMutation({ mutationFn: (body: ResetPasswordBody) => authApi.resetPassword(body) })
}

export function useSignOut() {
  return useMutation({ mutationFn: signOut })
}

// ---------------------------------------------------------------------------
// Current user & permissions
// ---------------------------------------------------------------------------

export function useCurrentUser() {
  return useAuthStore((state) => state.user)
}

export function useRole(): RoleName | null {
  return useAuthStore((state) => state.user?.role?.value ?? null)
}

/** True when the signed-in user has the permission (admins have them all). */
export function usePermission(permission: PermissionName): boolean {
  return useAuthStore((state) => state.permissions.includes(permission))
}

/** True when the user has at least one of the permissions. */
export function useAnyPermission(permissions: PermissionName[]): boolean {
  return useAuthStore((state) => permissions.some((p) => state.permissions.includes(p)))
}
