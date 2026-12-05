import { Pencil, Plus, Search, Trash2, UserRoundX, Users } from 'lucide-react'
import { useState } from 'react'
import { PageHeader } from '@/app/layout/PageHeader'
import {
  Avatar,
  Badge,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  Input,
  Pagination,
  Select,
  Skeleton,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from '@/components/ui'
import { useCurrentUser } from '@/features/auth/hooks'
import { formatRelative } from '@/lib/format'
import { notify } from '@/lib/notify'
import { useUrlParams, useUrlSearch } from '@/lib/url-state'
import { UserFormModal } from '../components/UserFormModal'
import { useAdminUsers, useChangeUserRole, useChangeUserStatus, useDeleteAdminUser } from '../hooks'
import { ROLE_OPTIONS } from '../types'
import type { AdminUserListParams, RoleName, User } from '../types'

const STATUS_OPTIONS = [
  { value: '1', label: 'Active' },
  { value: '0', label: 'Deactivated' },
]

const SORT_OPTIONS = [
  { value: 'name', label: 'Name (A–Z)' },
  { value: '-created_at', label: 'Newest' },
  { value: '-last_seen_at', label: 'Last seen' },
]

type Confirm = { kind: 'status' | 'delete'; user: User } | null

/** /admin/users?search=&role=&active=&sort=&page= — users.manage */
export function AdminUsersPage() {
  const me = useCurrentUser()
  const { params, set } = useUrlParams()
  const search = useUrlSearch()
  const role = (params.get('role') as RoleName | null) ?? undefined
  const active = params.get('active')
  const sort = (params.get('sort') as AdminUserListParams['sort'] | null) ?? 'name'
  const page = Math.max(1, Number(params.get('page')) || 1)

  const users = useAdminUsers({
    search: search.value || undefined,
    role,
    is_active: active === null ? undefined : active === '1',
    sort,
    page,
    per_page: 15,
  })
  const changeRole = useChangeUserRole()
  const changeStatus = useChangeUserStatus()
  const remove = useDeleteAdminUser()

  const [creating, setCreating] = useState(false)
  const [editing, setEditing] = useState<User | null>(null)
  const [confirm, setConfirm] = useState<Confirm>(null)

  const onConfirm = () => {
    if (!confirm) return
    const { user } = confirm
    const done = (message: string | null | undefined, fallback: string) => {
      notify.success(message ?? fallback)
      setConfirm(null)
    }
    if (confirm.kind === 'delete') {
      remove.mutate(user, { onSuccess: ({ message }) => done(message, 'User deleted.') })
    } else {
      changeStatus.mutate(
        { id: user.id, active: !user.is_active },
        {
          onSuccess: ({ message }) =>
            done(message, user.is_active ? 'User deactivated.' : 'User activated.'),
        },
      )
    }
  }

  return (
    <>
      <PageHeader
        title="Users"
        actions={
          <Button pill onClick={() => setCreating(true)}>
            New user <Plus />
          </Button>
        }
      />

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="w-full sm:w-64">
          <Input
            type="search"
            aria-label="Search users"
            placeholder="Search name or email"
            leadingIcon={<Search />}
            value={search.text}
            onChange={(event) => search.setText(event.target.value)}
          />
        </div>
        <Select
          variant="pill"
          aria-label="Role"
          placeholder="All roles"
          options={ROLE_OPTIONS}
          value={role ?? ''}
          onChange={(event) => set('role', event.target.value || undefined)}
        />
        <Select
          variant="pill"
          aria-label="Status"
          placeholder="All statuses"
          options={STATUS_OPTIONS}
          value={active ?? ''}
          onChange={(event) => set('active', event.target.value || undefined)}
        />
        <Select
          variant="pill"
          aria-label="Sort"
          options={SORT_OPTIONS}
          value={sort}
          onChange={(event) =>
            set('sort', event.target.value === 'name' ? undefined : event.target.value)
          }
        />
      </div>

      <Card className="p-2">
        {users.error && !users.data ? (
          <ErrorState error={users.error} onRetry={() => void users.refetch()} />
        ) : !users.data ? (
          <div className="space-y-2 p-2">
            {Array.from({ length: 6 }, (_, index) => (
              <Skeleton key={index} className="h-12 w-full" />
            ))}
          </div>
        ) : users.data.items.length === 0 ? (
          <EmptyState icon={<Users />} title="No users found" description="Try other filters." />
        ) : (
          <div className="px-2 pb-2" aria-busy={users.isFetching}>
            <Table>
              <TableHead>
                <tr>
                  <TableHeaderCell>User</TableHeaderCell>
                  <TableHeaderCell>Role</TableHeaderCell>
                  <TableHeaderCell>Status</TableHeaderCell>
                  <TableHeaderCell>Last seen</TableHeaderCell>
                  <TableHeaderCell className="text-end">Actions</TableHeaderCell>
                </tr>
              </TableHead>
              <TableBody>
                {users.data.items.map((user) => {
                  const isMe = user.id === me?.id
                  return (
                    <TableRow key={user.id}>
                      <TableCell>
                        <span className="flex items-center gap-3">
                          <Avatar name={user.name} src={user.avatar_url} size="sm" />
                          <span className="min-w-0">
                            <span className="block truncate font-medium">
                              {user.name}
                              {isMe && <span className="ms-1.5 text-xs text-muted">(you)</span>}
                            </span>
                            <span className="block truncate text-xs text-muted">{user.email}</span>
                          </span>
                        </span>
                      </TableCell>
                      <TableCell>
                        <Select
                          variant="pill"
                          aria-label={`Role of ${user.name}`}
                          options={ROLE_OPTIONS}
                          value={user.role?.value ?? ''}
                          disabled={isMe || changeRole.isPending}
                          title={isMe ? "You can't change your own role." : undefined}
                          onChange={(event) =>
                            changeRole.mutate(
                              { id: user.id, role: event.target.value as RoleName },
                              {
                                onSuccess: ({ message }) =>
                                  notify.success(message ?? `${user.name}'s role was changed.`),
                              },
                            )
                          }
                        />
                      </TableCell>
                      <TableCell>
                        <Badge tone={user.is_active ? 'success' : 'neutral'} dot>
                          {user.is_active ? 'Active' : 'Deactivated'}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-muted">
                        {user.last_seen_at ? formatRelative(user.last_seen_at) : 'Never'}
                      </TableCell>
                      <TableCell>
                        <span className="flex justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="size-8"
                            aria-label={`Edit ${user.name}`}
                            onClick={() => setEditing(user)}
                          >
                            <Pencil className="size-4" />
                          </Button>
                          {!isMe && (
                            <>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => setConfirm({ kind: 'status', user })}
                              >
                                {user.is_active ? (
                                  <>
                                    <UserRoundX /> Deactivate
                                  </>
                                ) : (
                                  'Activate'
                                )}
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="size-8 text-muted hover:text-danger"
                                aria-label={`Delete ${user.name}`}
                                onClick={() => setConfirm({ kind: 'delete', user })}
                              >
                                <Trash2 className="size-4" />
                              </Button>
                            </>
                          )}
                        </span>
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
            <div className="px-2">
              <Pagination
                meta={users.data.pagination}
                itemLabel="users"
                onPageChange={(next) => set('page', next > 1 ? String(next) : undefined)}
              />
            </div>
          </div>
        )}
      </Card>

      <UserFormModal open={creating} onOpenChange={setCreating} />
      <UserFormModal
        open={editing !== null}
        onOpenChange={(open) => !open && setEditing(null)}
        user={editing ?? undefined}
      />

      <ConfirmDialog
        open={confirm !== null}
        onOpenChange={(open) => !open && setConfirm(null)}
        title={
          confirm?.kind === 'delete'
            ? 'Delete user'
            : confirm?.user.is_active
              ? 'Deactivate user'
              : 'Activate user'
        }
        description={
          confirm?.kind === 'delete'
            ? `Delete ${confirm.user.name}? They lose access, and their work stays in the projects.`
            : confirm?.user.is_active
              ? `${confirm.user.name} won't be able to sign in until you activate them again.`
              : `${confirm?.user.name ?? ''} will be able to sign in again.`
        }
        confirmLabel={
          confirm?.kind === 'delete'
            ? 'Delete'
            : confirm?.user.is_active
              ? 'Deactivate'
              : 'Activate'
        }
        destructive={confirm?.kind === 'delete' || Boolean(confirm?.user.is_active)}
        loading={remove.isPending || changeStatus.isPending}
        onConfirm={onConfirm}
      />
    </>
  )
}
