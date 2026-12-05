import { Crown, UserMinus, UserPlus } from 'lucide-react'
import { useState } from 'react'
import type { FormEvent } from 'react'
import {
  Avatar,
  Badge,
  Button,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  Field,
  Input,
  Modal,
  Skeleton,
} from '@/components/ui'
import { UserPicker } from '@/features/users/components/UserPicker'
import { notifyFieldErrors } from '@/lib/forms'
import { notify } from '@/lib/notify'
import type { UserSummary } from '@/types/models'
import { useAddTeamMembers, useRemoveTeamMember, useTeam, useUpdateTeamMember } from '../hooks'
import type { TeamMember } from '../types'

export interface TeamMembersModalProps {
  teamId: number | undefined
  onOpenChange: (open: boolean) => void
}

/** Members of a team: add people, set their position and the leader, remove them. */
export function TeamMembersModal({ teamId, onOpenChange }: TeamMembersModalProps) {
  const team = useTeam(teamId)
  const [removing, setRemoving] = useState<TeamMember | null>(null)
  const remove = useRemoveTeamMember(teamId ?? 0)
  const members = team.data?.members ?? []

  return (
    <Modal
      open={teamId !== undefined}
      onOpenChange={onOpenChange}
      title={team.data ? `${team.data.name} members` : 'Team members'}
      size="lg"
    >
      {team.error && !team.data ? (
        <ErrorState error={team.error} onRetry={() => void team.refetch()} />
      ) : !team.data ? (
        <Skeleton className="h-40 w-full" />
      ) : (
        <div className="space-y-5">
          <AddMembers teamId={team.data.id} excludeIds={members.map((member) => member.id)} />

          {members.length === 0 ? (
            <EmptyState icon={<UserPlus />} title="No members yet" />
          ) : (
            <ul className="divide-y divide-border" aria-label="Members">
              {members.map((member) => (
                <MemberRow
                  key={member.id}
                  teamId={team.data!.id}
                  member={member}
                  onRemove={() => setRemoving(member)}
                />
              ))}
            </ul>
          )}
        </div>
      )}

      <ConfirmDialog
        open={removing !== null}
        onOpenChange={(open) => !open && setRemoving(null)}
        title="Remove member"
        description={
          removing &&
          `Remove ${removing.name} from ${team.data?.name ?? 'the team'}? Their tasks stay assigned.`
        }
        confirmLabel="Remove"
        destructive
        loading={remove.isPending}
        onConfirm={() =>
          removing &&
          remove.mutate(removing.id, {
            onSuccess: ({ message }) => {
              notify.success(message ?? 'Member removed.')
              setRemoving(null)
            },
          })
        }
      />
    </Modal>
  )
}

function AddMembers({ teamId, excludeIds }: { teamId: number; excludeIds: number[] }) {
  const [people, setPeople] = useState<UserSummary[]>([])
  const [position, setPosition] = useState('')
  const add = useAddTeamMembers(teamId)

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (people.length === 0) return
    add.mutate(
      people.map((person) => ({ user_id: person.id, position: position.trim() || null })),
      {
        onSuccess: ({ message }) => {
          notify.success(message ?? 'Members added.')
          setPeople([])
          setPosition('')
        },
        onError: notifyFieldErrors,
      },
    )
  }

  return (
    <form onSubmit={submit} className="grid gap-2 sm:grid-cols-[1fr_12rem_auto] sm:items-end">
      <UserPicker
        label="Add people"
        placeholder="Search people"
        value={people}
        onChange={setPeople}
        excludeIds={excludeIds}
      />
      <Field label="Position (optional)">
        <Input
          placeholder="e.g. UI Designer"
          maxLength={100}
          value={position}
          onChange={(event) => setPosition(event.target.value)}
        />
      </Field>
      <Button type="submit" loading={add.isPending} disabled={people.length === 0}>
        <UserPlus /> Add
      </Button>
    </form>
  )
}

function MemberRow({
  teamId,
  member,
  onRemove,
}: {
  teamId: number
  member: TeamMember
  onRemove: () => void
}) {
  const update = useUpdateTeamMember(teamId)
  const [position, setPosition] = useState(member.position ?? '')
  const changed = position.trim() !== (member.position ?? '')

  const savePosition = (event: FormEvent) => {
    event.preventDefault()
    update.mutate(
      { userId: member.id, position: position.trim() || null },
      { onSuccess: () => notify.success('Position saved.'), onError: notifyFieldErrors },
    )
  }

  return (
    <li className="flex flex-wrap items-center gap-3 py-3">
      <Avatar name={member.name} src={member.avatar_url} size="sm" />
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-2 truncate text-sm font-medium">
          {member.name}
          {member.is_leader && (
            <Badge tone="warning">
              <Crown className="size-3" aria-hidden /> Leader
            </Badge>
          )}
        </p>
        <form onSubmit={savePosition} className="mt-1 flex items-center gap-2">
          <Input
            aria-label={`Position of ${member.name}`}
            placeholder="Position"
            maxLength={100}
            value={position}
            onChange={(event) => setPosition(event.target.value)}
            className="h-8 max-w-56 text-xs"
          />
          {changed && (
            <Button type="submit" size="sm" variant="secondary" loading={update.isPending}>
              Save
            </Button>
          )}
        </form>
      </div>
      {!member.is_leader && (
        <Button
          variant="ghost"
          size="sm"
          disabled={update.isPending}
          onClick={() =>
            update.mutate(
              { userId: member.id, is_leader: true },
              { onSuccess: () => notify.success(`${member.name} is now the leader.`) },
            )
          }
        >
          <Crown /> Make leader
        </Button>
      )}
      <Button
        variant="ghost"
        size="icon"
        className="size-8 text-muted hover:text-danger"
        aria-label={`Remove ${member.name}`}
        onClick={onRemove}
      >
        <UserMinus className="size-4" />
      </Button>
    </li>
  )
}
