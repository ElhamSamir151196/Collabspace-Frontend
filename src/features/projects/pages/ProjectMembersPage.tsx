import { UserMinus, UserPlus, Users } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import {
  Avatar,
  Badge,
  Button,
  Card,
  CardHeader,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  Modal,
  Skeleton,
} from '@/components/ui'
import { UserPicker } from '@/features/users/components/UserPicker'
import { notify } from '@/lib/notify'
import type { UserSummary } from '@/types/models'
import { useProjectContext } from '../context'
import {
  useAddProjectGuests,
  useProjectGuests,
  useProjectMembers,
  useRemoveProjectGuest,
} from '../hooks'

/**
 * Members tab: everyone in the project (manager + team members + guests),
 * and the guests list, which the project manager can change.
 */
export function ProjectMembersPage() {
  const { project } = useProjectContext()
  const members = useProjectMembers(project.slug)
  const guests = useProjectGuests(project.slug)
  const removeGuest = useRemoveProjectGuest(project.slug)
  const [adding, setAdding] = useState(false)
  const [removing, setRemoving] = useState<UserSummary | null>(null)
  const canManage = project.can.manage_members

  const guestIds = new Set((guests.data ?? []).map((guest) => guest.id))

  return (
    <div className="grid items-start gap-4 lg:grid-cols-3">
      <Card className="lg:col-span-2">
        <CardHeader title={`Members${members.data ? ` (${members.data.length})` : ''}`} />
        {members.error ? (
          <ErrorState error={members.error} onRetry={() => void members.refetch()} />
        ) : !members.data ? (
          <ListSkeleton />
        ) : members.data.length === 0 ? (
          <EmptyState icon={<Users />} title="No members yet" />
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2">
            {members.data.map((member) => (
              <li
                key={member.id}
                className="flex items-center gap-3 rounded-lg border border-border p-3"
              >
                <Avatar name={member.name} src={member.avatar_url} size="md" />
                <div className="min-w-0 flex-1">
                  <Link
                    to={`/users/${member.id}`}
                    className="block truncate text-sm font-medium hover:text-primary hover:underline"
                  >
                    {member.name}
                  </Link>
                  <p className="truncate text-xs text-muted">{member.job_title ?? '—'}</p>
                </div>
                {project.manager?.id === member.id ? (
                  <Badge tone="primary">Manager</Badge>
                ) : (
                  guestIds.has(member.id) && <Badge tone="neutral">Guest</Badge>
                )}
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card>
        <CardHeader
          title="Guests"
          action={
            canManage && (
              <Button size="sm" variant="secondary" onClick={() => setAdding(true)}>
                <UserPlus /> Add
              </Button>
            )
          }
        />
        <p className="mb-3 text-xs text-muted">
          People added to the project directly, without being in one of its teams.
        </p>
        {guests.error ? (
          <ErrorState error={guests.error} onRetry={() => void guests.refetch()} />
        ) : !guests.data ? (
          <ListSkeleton />
        ) : guests.data.length === 0 ? (
          <p className="py-4 text-center text-sm text-muted">No guests.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {guests.data.map((guest) => (
              <li key={guest.id} className="flex items-center gap-2">
                <Avatar name={guest.name} src={guest.avatar_url} size="sm" />
                <span className="min-w-0 flex-1 truncate text-sm">{guest.name}</span>
                {canManage && (
                  <Button
                    variant="ghost"
                    size="icon"
                    className="size-8 text-muted hover:text-danger"
                    aria-label={`Remove ${guest.name}`}
                    onClick={() => setRemoving(guest)}
                  >
                    <UserMinus />
                  </Button>
                )}
              </li>
            ))}
          </ul>
        )}
      </Card>

      {canManage && (
        <AddGuestsModal
          open={adding}
          onOpenChange={setAdding}
          slug={project.slug}
          excludeIds={(members.data ?? []).map((member) => member.id)}
        />
      )}

      <ConfirmDialog
        open={removing !== null}
        onOpenChange={(open) => !open && setRemoving(null)}
        title="Remove guest?"
        description={
          <>
            <strong className="text-foreground">{removing?.name}</strong> will lose access to this
            project unless they are in one of its teams.
          </>
        }
        confirmLabel="Remove"
        destructive
        loading={removeGuest.isPending}
        onConfirm={() =>
          removing &&
          removeGuest.mutate(removing.id, {
            onSuccess: ({ message }) => notify.success(message ?? 'Guest removed.'),
            onSettled: () => setRemoving(null),
          })
        }
      />
    </div>
  )
}

function AddGuestsModal({
  open,
  onOpenChange,
  slug,
  excludeIds,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  slug: string
  excludeIds: number[]
}) {
  const addGuests = useAddProjectGuests(slug)
  const [people, setPeople] = useState<UserSummary[]>([])

  const close = (next: boolean) => {
    if (addGuests.isPending) return
    if (!next) setPeople([])
    onOpenChange(next)
  }

  return (
    <Modal
      open={open}
      onOpenChange={close}
      title="Add Guests"
      footer={
        <>
          <Button variant="secondary" onClick={() => close(false)}>
            Cancel
          </Button>
          <Button
            disabled={people.length === 0}
            loading={addGuests.isPending}
            onClick={() =>
              addGuests.mutate(
                people.map((person) => person.id),
                {
                  onSuccess: ({ message }) => {
                    notify.success(message ?? 'Guests added.')
                    setPeople([])
                    onOpenChange(false)
                  },
                },
              )
            }
          >
            Add {people.length > 0 ? `(${people.length})` : ''}
          </Button>
        </>
      }
    >
      <UserPicker
        label="People"
        placeholder="Search by name"
        value={people}
        onChange={setPeople}
        excludeIds={excludeIds}
      />
    </Modal>
  )
}

function ListSkeleton() {
  return (
    <div className="space-y-3">
      {Array.from({ length: 4 }, (_, index) => (
        <Skeleton key={index} className="h-12 w-full" />
      ))}
    </div>
  )
}
