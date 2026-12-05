import {
  Ban,
  CalendarDays,
  Check,
  Clock,
  FolderKanban,
  ImageIcon,
  ImageOff,
  MoreHorizontal,
  Pencil,
  Trash2,
  X,
} from 'lucide-react'
import { useRef, useState } from 'react'
import type { ChangeEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { PageHeader } from '@/app/layout/PageHeader'
import { useCurrentUser } from '@/features/auth/hooks'
import {
  AvatarGroup,
  Button,
  Card,
  ConfirmDialog,
  DropdownMenu,
  DropdownMenuItem,
  DropdownMenuSeparator,
  EmptyState,
  ErrorState,
  PageLoader,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/ui'
import { formatDate } from '@/lib/format'
import { notify } from '@/lib/notify'
import { JoinButton } from '../components/JoinButton'
import { MeetingStateBadge } from '../components/MeetingCard'
import { MeetingCover } from '../components/MeetingCover'
import { MeetingFormModal } from '../components/MeetingFormModal'
import { NotesPanel } from '../components/NotesPanel'
import { ParticipantsPanel } from '../components/ParticipantsPanel'
import { SummaryPanel } from '../components/SummaryPanel'
import { TranscriptPanel } from '../components/TranscriptPanel'
import {
  useCancelMeeting,
  useDeleteMeeting,
  useDeleteMeetingCover,
  useMeeting,
  useMeetingDeleted,
  useRespondToMeeting,
  useUpdateMeetingCover,
} from '../hooks'
import type { Meeting, MeetingResponse } from '../types'
import { meetingTimeRange } from '../week'

const COVER_ACCEPT = '.jpg,.jpeg,.png,.webp'
const COVER_MAX_BYTES = 4 * 1024 * 1024

/** /meetings/:id — Figma "Live Meeting". */
export function MeetingDetailsPage() {
  const { id } = useParams()
  const meetingId = Number(id) || 0
  const meeting = useMeeting(meetingId)
  const deleted = useMeetingDeleted(meetingId)

  if (deleted) {
    return (
      <Card>
        <EmptyState
          icon={<CalendarDays />}
          title="This meeting was deleted"
          action={
            <Button asChild variant="secondary">
              <Link to="/meetings">Back to meetings</Link>
            </Button>
          }
        />
      </Card>
    )
  }
  if (meeting.error && !meeting.data) {
    return (
      <Card>
        <ErrorState error={meeting.error} onRetry={() => void meeting.refetch()} />
      </Card>
    )
  }
  if (!meeting.data) {
    return meetingId > 0 ? (
      <PageLoader />
    ) : (
      <Card>
        <EmptyState icon={<CalendarDays />} title="Meeting not found" />
      </Card>
    )
  }
  return <MeetingDetails meeting={meeting.data} />
}

function MeetingDetails({ meeting }: { meeting: Meeting }) {
  const [editing, setEditing] = useState(false)

  return (
    <>
      <PageHeader
        breadcrumbs={[{ label: 'Meetings', to: '/meetings' }, { label: meeting.title }]}
        title={
          <span className="flex flex-wrap items-center gap-2">
            {meeting.title}
            <MeetingStateBadge meeting={meeting} />
          </span>
        }
        meta={<MeetingMeta meeting={meeting} />}
        actions={<MeetingActions meeting={meeting} onEdit={() => setEditing(true)} />}
      />

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="min-w-0 space-y-6">
          <MeetingCover meeting={meeting} />
          <ResponseBar meeting={meeting} />

          {meeting.description && (
            <Card>
              <h2 className="mb-1 text-sm font-semibold">About this meeting</h2>
              <p className="text-sm whitespace-pre-wrap text-muted">{meeting.description}</p>
            </Card>
          )}

          <Card>
            <Tabs defaultValue="summary">
              <TabsList aria-label="Meeting">
                <TabsTrigger value="summary">AI Summary</TabsTrigger>
                <TabsTrigger value="notes">Note</TabsTrigger>
                <TabsTrigger value="comments">Comments</TabsTrigger>
                <TabsTrigger value="people">
                  Participants ({meeting.participants_count ?? meeting.participants?.length ?? 0})
                </TabsTrigger>
              </TabsList>
              <TabsContent value="summary" className="pt-4">
                <SummaryPanel meeting={meeting} />
              </TabsContent>
              <TabsContent value="notes" className="pt-4">
                <NotesPanel meeting={meeting} type="note" />
              </TabsContent>
              <TabsContent value="comments" className="pt-4">
                <NotesPanel meeting={meeting} type="comment" />
              </TabsContent>
              <TabsContent value="people" className="pt-4">
                <ParticipantsPanel meeting={meeting} />
              </TabsContent>
            </Tabs>
          </Card>
        </div>

        <TranscriptPanel meeting={meeting} />
      </div>

      {meeting.can?.update && (
        <MeetingFormModal open={editing} onOpenChange={setEditing} meeting={meeting} />
      )}
    </>
  )
}

/** Project · people · date · time (under the title). */
function MeetingMeta({ meeting }: { meeting: Meeting }) {
  return (
    <span className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-muted">
      {meeting.project && (
        <Link
          to={`/projects/${meeting.project.slug}`}
          className="inline-flex items-center gap-1.5 hover:text-primary"
        >
          <FolderKanban className="size-3.5 text-primary" aria-hidden />
          {meeting.project.name}
        </Link>
      )}
      {(meeting.participants?.length ?? 0) > 0 && (
        <AvatarGroup people={meeting.participants ?? []} max={6} />
      )}
      <span className="inline-flex items-center gap-1.5">
        <CalendarDays className="size-3.5" aria-hidden />
        {formatDate(meeting.date)}
      </span>
      <span className="inline-flex items-center gap-1.5">
        <Clock className="size-3.5" aria-hidden />
        {meetingTimeRange(meeting)}
      </span>
    </span>
  )
}

/** Join, plus a menu for the organizer / managers. */
function MeetingActions({ meeting, onEdit }: { meeting: Meeting; onEdit: () => void }) {
  const navigate = useNavigate()
  const fileInput = useRef<HTMLInputElement>(null)
  const [confirm, setConfirm] = useState<'cancel' | 'delete' | null>(null)
  const cancel = useCancelMeeting(meeting.id)
  const remove = useDeleteMeeting(meeting.id)
  const updateCover = useUpdateMeetingCover(meeting.id)
  const deleteCover = useDeleteMeetingCover(meeting.id)

  const active = meeting.state === 'upcoming' || meeting.state === 'live'
  const canUpdate = Boolean(meeting.can?.update)
  const canCover = Boolean(meeting.can?.manage_content)
  const hasMenu = canUpdate || canCover

  const onCoverPicked = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    if (file.size > COVER_MAX_BYTES) return notify.error('The image must be 4 MB or smaller.')
    updateCover.mutate(file, {
      onSuccess: ({ message }) => notify.success(message ?? 'Cover image updated.'),
    })
  }

  return (
    <div className="flex items-center gap-2">
      {active && <JoinButton meeting={meeting} />}

      {hasMenu && (
        <DropdownMenu
          trigger={
            <Button
              variant="secondary"
              size="icon"
              aria-label="Meeting actions"
              loading={updateCover.isPending || deleteCover.isPending}
            >
              <MoreHorizontal />
            </Button>
          }
        >
          {canUpdate && meeting.state !== 'cancelled' && (
            <DropdownMenuItem icon={<Pencil />} onSelect={onEdit}>
              Edit / reschedule
            </DropdownMenuItem>
          )}
          {canCover && (
            <DropdownMenuItem icon={<ImageIcon />} onSelect={() => fileInput.current?.click()}>
              {meeting.cover_url ? 'Change cover' : 'Add cover'}
            </DropdownMenuItem>
          )}
          {canCover && meeting.cover_url && (
            <DropdownMenuItem
              icon={<ImageOff />}
              onSelect={() =>
                deleteCover.mutate(undefined, {
                  onSuccess: ({ message }) => notify.success(message ?? 'Cover image removed.'),
                })
              }
            >
              Remove cover
            </DropdownMenuItem>
          )}
          {canUpdate && (
            <>
              <DropdownMenuSeparator />
              {meeting.state === 'upcoming' && (
                <DropdownMenuItem icon={<Ban />} onSelect={() => setConfirm('cancel')}>
                  Cancel meeting
                </DropdownMenuItem>
              )}
              <DropdownMenuItem icon={<Trash2 />} destructive onSelect={() => setConfirm('delete')}>
                Delete
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenu>
      )}

      <input
        ref={fileInput}
        type="file"
        accept={COVER_ACCEPT}
        className="hidden"
        tabIndex={-1}
        aria-hidden
        onChange={onCoverPicked}
      />

      <ConfirmDialog
        open={confirm === 'cancel'}
        onOpenChange={(open) => !open && setConfirm(null)}
        title="Cancel meeting"
        description={`“${meeting.title}” will be cancelled and its participants notified.`}
        confirmLabel="Cancel meeting"
        cancelLabel="Keep meeting"
        destructive
        loading={cancel.isPending}
        onConfirm={() =>
          cancel.mutate(undefined, {
            onSuccess: ({ message }) => {
              notify.success(message ?? 'Meeting cancelled.')
              setConfirm(null)
            },
          })
        }
      />
      <ConfirmDialog
        open={confirm === 'delete'}
        onOpenChange={(open) => !open && setConfirm(null)}
        title="Delete meeting"
        description={`Delete “${meeting.title}” with its notes and transcript? This can't be undone.`}
        confirmLabel="Delete"
        destructive
        loading={remove.isPending}
        onConfirm={() =>
          remove.mutate(undefined, {
            onSuccess: ({ message }) => {
              notify.success(message ?? 'Meeting deleted.')
              void navigate('/meetings', { replace: true })
            },
          })
        }
      />
    </div>
  )
}

/** "Will you attend?" for invited participants (not the organizer) of an upcoming meeting. */
function ResponseBar({ meeting }: { meeting: Meeting }) {
  const user = useCurrentUser()
  const respond = useRespondToMeeting(meeting.id)
  const mine = meeting.my_attendance
  const isOrganizer = user !== null && meeting.created_by?.id === user.id
  if (!mine || isOrganizer || meeting.state !== 'upcoming' || mine.status.value === 'attended') {
    return null
  }

  const answer = (status: MeetingResponse) =>
    respond.mutate(status, {
      onSuccess: ({ message }) => notify.success(message ?? 'Your answer was saved.'),
    })

  return (
    <Card className="flex flex-wrap items-center justify-between gap-3 py-3">
      <p className="text-sm">
        {mine.status.value === 'invited' ? (
          'Will you attend?'
        ) : (
          <>
            You <span className="font-medium">{mine.status.label.toLowerCase()}</span> this
            invitation.
          </>
        )}
      </p>
      <div className="flex gap-2" aria-busy={respond.isPending}>
        <Button
          size="sm"
          variant={mine.status.value === 'accepted' ? 'primary' : 'secondary'}
          aria-pressed={mine.status.value === 'accepted'}
          disabled={respond.isPending}
          onClick={() => answer('accepted')}
        >
          <Check /> Accept
        </Button>
        <Button
          size="sm"
          variant={mine.status.value === 'declined' ? 'danger' : 'secondary'}
          aria-pressed={mine.status.value === 'declined'}
          disabled={respond.isPending}
          onClick={() => answer('declined')}
        >
          <X /> Decline
        </Button>
      </div>
    </Card>
  )
}
