import { MessageSquare, NotebookPen, Pencil, Trash2 } from 'lucide-react'
import { useState } from 'react'
import type { FormEvent } from 'react'
import { Avatar, Button, EmptyState, ErrorState, Skeleton, Textarea } from '@/components/ui'
import { formatRelative } from '@/lib/format'
import { notify } from '@/lib/notify'
import {
  useAddMeetingNote,
  useDeleteMeetingNote,
  useMeetingNotes,
  useUpdateMeetingNote,
} from '../hooks'
import type { Meeting, MeetingNote, MeetingNoteType } from '../types'

const MAX_LENGTH = 5000

const WORDING: Record<MeetingNoteType, { empty: string; placeholder: string; add: string }> = {
  note: {
    empty: 'No notes yet',
    placeholder: 'Write a note for this meeting…',
    add: 'Add note',
  },
  comment: {
    empty: 'No comments yet',
    placeholder: 'Write a comment…',
    add: 'Comment',
  },
}

/** "Note" / "Comments" tabs: participants and managers write; authors edit their own. */
export function NotesPanel({ meeting, type }: { meeting: Meeting; type: MeetingNoteType }) {
  const notes = useMeetingNotes(meeting.id)
  const items = (notes.data ?? []).filter((note) => note.type.value === type)
  const wording = WORDING[type]

  return (
    <div className="space-y-4">
      {meeting.can?.add_note && <NoteComposer meetingId={meeting.id} type={type} />}

      {notes.error && !notes.data ? (
        <ErrorState error={notes.error} onRetry={() => void notes.refetch()} />
      ) : !notes.data ? (
        <Skeleton className="h-24 w-full" />
      ) : items.length === 0 ? (
        <EmptyState
          icon={type === 'note' ? <NotebookPen /> : <MessageSquare />}
          title={wording.empty}
        />
      ) : (
        <ul className="space-y-3">
          {items.map((note) => (
            <li key={note.id}>
              <NoteItem meetingId={meeting.id} note={note} />
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function NoteComposer({ meetingId, type }: { meetingId: number; type: MeetingNoteType }) {
  const [body, setBody] = useState('')
  const add = useAddMeetingNote(meetingId)
  const wording = WORDING[type]

  const submit = (event: FormEvent) => {
    event.preventDefault()
    const text = body.trim()
    if (!text) return
    add.mutate({ type, body: text }, { onSuccess: () => setBody('') })
  }

  return (
    <form onSubmit={submit} className="space-y-2">
      <Textarea
        rows={3}
        aria-label={wording.placeholder}
        placeholder={wording.placeholder}
        maxLength={MAX_LENGTH}
        value={body}
        onChange={(event) => setBody(event.target.value)}
      />
      <div className="flex justify-end">
        <Button type="submit" size="sm" loading={add.isPending} disabled={!body.trim()}>
          {wording.add}
        </Button>
      </div>
    </form>
  )
}

function NoteItem({ meetingId, note }: { meetingId: number; note: MeetingNote }) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(note.body)
  const update = useUpdateMeetingNote(meetingId)
  const remove = useDeleteMeetingNote(meetingId)

  const save = (event: FormEvent) => {
    event.preventDefault()
    const text = draft.trim()
    if (!text) return
    update.mutate(
      { note, body: text },
      {
        onSuccess: () => {
          setEditing(false)
          notify.success('Updated.')
        },
      },
    )
  }

  return (
    <article className="flex gap-3 rounded-lg border border-border p-3">
      <Avatar name={note.author?.name ?? 'Deleted user'} src={note.author?.avatar_url} size="sm" />
      <div className="min-w-0 flex-1">
        <header className="flex flex-wrap items-center gap-x-2 text-xs">
          <span className="font-medium">{note.author?.name ?? 'Deleted user'}</span>
          {note.created_at && <span className="text-muted">{formatRelative(note.created_at)}</span>}
          {note.is_edited && <span className="text-muted">(edited)</span>}
          <span className="ms-auto flex gap-1">
            {note.can?.update && !editing && (
              <Button
                variant="ghost"
                size="icon"
                className="size-7 text-muted"
                aria-label="Edit"
                onClick={() => {
                  setDraft(note.body)
                  setEditing(true)
                }}
              >
                <Pencil className="size-3.5" />
              </Button>
            )}
            {note.can?.delete && (
              <Button
                variant="ghost"
                size="icon"
                className="size-7 text-muted hover:text-danger"
                aria-label="Delete"
                loading={remove.isPending}
                onClick={() => remove.mutate(note)}
              >
                <Trash2 className="size-3.5" />
              </Button>
            )}
          </span>
        </header>

        {editing ? (
          <form onSubmit={save} className="mt-2 space-y-2">
            <Textarea
              rows={3}
              aria-label="Edit"
              maxLength={MAX_LENGTH}
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
            />
            <div className="flex justify-end gap-2">
              <Button variant="secondary" size="sm" onClick={() => setEditing(false)}>
                Cancel
              </Button>
              <Button type="submit" size="sm" loading={update.isPending} disabled={!draft.trim()}>
                Save
              </Button>
            </div>
          </form>
        ) : (
          <p className="mt-1 text-sm break-words whitespace-pre-wrap">{note.body}</p>
        )}
      </div>
    </article>
  )
}
