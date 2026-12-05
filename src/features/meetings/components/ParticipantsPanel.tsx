import { UserMinus, UserPlus } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { Avatar, Badge, Button, ConfirmDialog, EmptyState } from '@/components/ui'
import type { BadgeTone } from '@/components/ui'
import { useProjectMembers } from '@/features/projects/hooks'
import { UserPicker } from '@/features/users/components/UserPicker'
import { notifyFieldErrors } from '@/lib/forms'
import { notify } from '@/lib/notify'
import type { UserSummary } from '@/types/models'
import { useAddMeetingParticipants, useRemoveMeetingParticipant } from '../hooks'
import type { AttendanceStatus, Meeting, MeetingParticipant } from '../types'

const ATTENDANCE_TONE: Record<AttendanceStatus, BadgeTone> = {
  invited: 'neutral',
  accepted: 'success',
  declined: 'danger',
  attended: 'primary',
}

/** Who is invited and how they answered; managers invite more people or remove them. */
export function ParticipantsPanel({ meeting }: { meeting: Meeting }) {
  const participants = meeting.participants ?? []
  const canManage = Boolean(meeting.can?.manage_participants) && meeting.state !== 'cancelled'
  const [removing, setRemoving] = useState<MeetingParticipant | null>(null)
  const remove = useRemoveMeetingParticipant(meeting.id)

  return (
    <div className="space-y-4">
      {canManage && meeting.project && (
        <InviteForm meeting={meeting} projectSlug={meeting.project.slug} />
      )}

      {participants.length === 0 ? (
        <EmptyState icon={<UserPlus />} title="Nobody is invited yet" />
      ) : (
        <ul className="divide-y divide-border">
          {participants.map((person) => (
            <li key={person.id} className="flex items-center gap-3 py-2.5">
              <Avatar name={person.name} src={person.avatar_url} size="sm" />
              <span className="min-w-0 flex-1">
                <Link
                  to={`/users/${person.id}`}
                  className="block truncate text-sm font-medium hover:text-primary"
                >
                  {person.name}
                  {meeting.created_by?.id === person.id && (
                    <span className="ms-1.5 text-xs font-normal text-muted">Organizer</span>
                  )}
                </Link>
                {person.job_title && (
                  <span className="block truncate text-xs text-muted">{person.job_title}</span>
                )}
              </span>
              <Badge tone={ATTENDANCE_TONE[person.attendance_status.value]}>
                {person.attendance_status.label}
              </Badge>
              {canManage && meeting.created_by?.id !== person.id && (
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-8 text-muted hover:text-danger"
                  aria-label={`Remove ${person.name}`}
                  onClick={() => setRemoving(person)}
                >
                  <UserMinus className="size-4" />
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}

      <ConfirmDialog
        open={removing !== null}
        onOpenChange={(open) => !open && setRemoving(null)}
        title="Remove participant"
        description={removing && `Remove ${removing.name} from “${meeting.title}”?`}
        confirmLabel="Remove"
        destructive
        loading={remove.isPending}
        onConfirm={() =>
          removing &&
          remove.mutate(removing.id, {
            onSuccess: () => {
              notify.success('Participant removed.')
              setRemoving(null)
            },
          })
        }
      />
    </div>
  )
}

function InviteForm({ meeting, projectSlug }: { meeting: Meeting; projectSlug: string }) {
  const [people, setPeople] = useState<UserSummary[]>([])
  const members = useProjectMembers(projectSlug)
  const add = useAddMeetingParticipants(meeting.id)

  const invite = () =>
    add.mutate(
      people.map((person) => person.id),
      {
        onSuccess: ({ message }) => {
          notify.success(message ?? 'Participants invited.')
          setPeople([])
        },
        onError: notifyFieldErrors,
      },
    )

  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
      <div className="flex-1">
        <UserPicker
          label="Invite people"
          placeholder="Search project members"
          options={members.data ?? []}
          excludeIds={(meeting.participants ?? []).map((person) => person.id)}
          value={people}
          onChange={setPeople}
        />
      </div>
      <Button onClick={invite} loading={add.isPending} disabled={people.length === 0}>
        <UserPlus /> Invite
      </Button>
    </div>
  )
}
