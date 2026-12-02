import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuthStore } from '@/features/auth/store'
import type { User } from '@/features/auth/types'
import { profileApi } from './api'
import type { PasswordChangeValues, ProfileUpdateValues } from './types'

export const profileKeys = {
  all: ['profile'] as const,
  me: () => [...profileKeys.all, 'me'] as const,
  user: (id: number) => [...profileKeys.all, 'user', id] as const,
  report: (id: number) => [...profileKeys.all, 'report', id] as const,
}

/** My profile, or another user's when `userId` is given. */
export function useProfile(userId?: number) {
  return useQuery({
    queryKey: userId ? profileKeys.user(userId) : profileKeys.me(),
    queryFn: () => (userId ? profileApi.user(userId) : profileApi.me()),
  })
}

export function useUserReport(userId: number | undefined) {
  return useQuery({
    queryKey: profileKeys.report(userId ?? 0),
    queryFn: () => profileApi.report(userId!),
    enabled: userId !== undefined,
    retry: false,
  })
}

/** Keeps the profile cache and the signed-in user (top bar) in step after a change. */
function useApplyUser() {
  const client = useQueryClient()
  return (user: User) => {
    client.setQueryData(profileKeys.me(), user)
    useAuthStore.getState().setUser(user)
  }
}

export function useUpdateProfile() {
  const apply = useApplyUser()
  return useMutation({
    mutationFn: (values: ProfileUpdateValues) => profileApi.update(values),
    onSuccess: ({ data }) => apply(data),
  })
}

export function useUploadAvatar() {
  const apply = useApplyUser()
  return useMutation({
    mutationFn: (file: File) => profileApi.uploadAvatar(file),
    onSuccess: ({ data }) => apply(data),
  })
}

export function useRemoveAvatar() {
  const apply = useApplyUser()
  return useMutation({
    mutationFn: () => profileApi.removeAvatar(),
    onSuccess: ({ data }) => apply(data),
  })
}

export function useChangePassword() {
  return useMutation({
    mutationFn: (values: PasswordChangeValues) => profileApi.changePassword(values),
  })
}
