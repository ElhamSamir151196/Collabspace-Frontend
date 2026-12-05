import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { QueryClient } from '@tanstack/react-query'
import { aiKeys } from '@/features/ai/hooks'
import { userKeys } from '@/features/users/hooks'
import type { Paginated } from '@/types/api'
import { adminApi } from './api'
import type {
  ActivityListParams,
  AdminUserCreateValues,
  AdminUserListParams,
  AdminUserUpdateValues,
  AiSettings,
  AiSettingsValues,
  RoleName,
  User,
} from './types'

export const adminKeys = {
  all: ['admin'] as const,
  users: () => [...adminKeys.all, 'users'] as const,
  userList: (params: AdminUserListParams) => [...adminKeys.users(), params] as const,
  activity: (params: ActivityListParams) => [...adminKeys.all, 'activity', params] as const,
  aiSettings: () => [...adminKeys.all, 'ai-settings'] as const,
}

// ---------------------------------------------------------------------------
// Users
// ---------------------------------------------------------------------------

export function useAdminUsers(params: AdminUserListParams) {
  return useQuery({
    queryKey: adminKeys.userList(params),
    queryFn: () => adminApi.users(params),
    placeholderData: keepPreviousData,
  })
}

/** Puts the changed user into every cached page at once (role / status / profile). */
function replaceUser(client: QueryClient, user: User) {
  client.setQueriesData<Paginated<User>>({ queryKey: adminKeys.users() }, (page) =>
    page ? { ...page, items: page.items.map((item) => (item.id === user.id ? user : item)) } : page,
  )
}

/** Other lists (people pickers, profiles) may show the user too. */
function refreshUsers(client: QueryClient) {
  void client.invalidateQueries({ queryKey: adminKeys.users() })
  void client.invalidateQueries({ queryKey: userKeys.all })
}

export function useCreateAdminUser() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (values: AdminUserCreateValues) => adminApi.createUser(values),
    onSuccess: () => refreshUsers(client),
  })
}

export function useUpdateAdminUser() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: ({ id, values }: { id: number; values: AdminUserUpdateValues }) =>
      adminApi.updateUser(id, values),
    onSuccess: ({ data }) => {
      replaceUser(client, data)
      refreshUsers(client)
    },
  })
}

export function useChangeUserRole() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: ({ id, role }: { id: number; role: RoleName }) => adminApi.changeRole(id, role),
    onSuccess: ({ data }) => replaceUser(client, data),
  })
}

export function useChangeUserStatus() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: ({ id, active }: { id: number; active: boolean }) =>
      adminApi.changeStatus(id, active),
    onSuccess: ({ data }) => replaceUser(client, data),
  })
}

export function useDeleteAdminUser() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (user: User) => adminApi.deleteUser(user.id),
    onSuccess: () => refreshUsers(client),
  })
}

// ---------------------------------------------------------------------------
// Activity log, AI settings
// ---------------------------------------------------------------------------

export function useActivityLog(params: ActivityListParams) {
  return useQuery({
    queryKey: adminKeys.activity(params),
    queryFn: () => adminApi.activity(params),
    placeholderData: keepPreviousData,
  })
}

export function useAiSettings() {
  return useQuery({ queryKey: adminKeys.aiSettings(), queryFn: adminApi.aiSettings })
}

export function useUpdateAiSettings() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (values: AiSettingsValues) => adminApi.updateAiSettings(values),
    onSuccess: ({ data }) => {
      client.setQueryData<AiSettings>(adminKeys.aiSettings(), data)
      // On / off and the allowed modules change what the AI widgets show.
      void client.invalidateQueries({ queryKey: aiKeys.status() })
    },
  })
}
