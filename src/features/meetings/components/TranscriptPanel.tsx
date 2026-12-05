import { FileText, Plus, Search, Trash2 } from 'lucide-react'
import { useState } from 'react'
import {
  Alert,
  Avatar,
  Button,
  Card,
  EmptyState,
  ErrorState,
  Input,
  Modal,
  Select,
  Skeleton,
  Textarea,
} from '@/components/ui'
import { toApiError } from '@/lib/api/errors'
import { useDebouncedValue } from '@/lib/hooks'
import { notify } from '@/lib/notify'
import type { TranscriptEntry } from '../api'
import { useAddTranscript, useDeleteTranscriptLine, useMeetingTranscripts } from '../hooks'
import type { Meeting } from '../types'

const languageNames = new Intl.DisplayNames(['en'], { type: 'language' })

function languageLabel(code: string): string {
  try {
    return languageNames.of(code) ?? code
  } catch {
    return code
  }
}

/** "Meeting Transcripts" (side panel): search, language, lines in time order. */
export function TranscriptPanel({ meeting }: { meeting: Meeting }) {
  const [search, setSearch] = useState('')
  const [language, setLanguage] = useState('')
  const [adding, setAdding] = useState(false)
  const query = useDebouncedValue(search.trim(), 350)
  const lines = useMeetingTranscripts(meeting.id, {
    search: query || undefined,
    language: language || undefined,
  })
  const remove = useDeleteTranscriptLine(meeting.id)
  const canManage = Boolean(meeting.can?.manage_content)

  const languages = (lines.data?.meta.languages as (string | null)[] | undefined) ?? []
  const languageOptions = languages
    .filter((code): code is string => Boolean(code))
    .map((code) => ({ value: code, label: languageLabel(code) }))

  return (
    <Card className="flex max-h-[calc(100vh-7rem)] flex-col lg:sticky lg:top-20">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="text-base font-semibold">Meeting Transcripts</h2>
        <div className="flex items-center gap-2">
          {languageOptions.length > 1 && (
            <Select
              variant="pill"
              aria-label="Language"
              placeholder="All languages"
              options={languageOptions}
              value={language}
              onChange={(event) => setLanguage(event.target.value)}
            />
          )}
          {canManage && (
            <Button variant="secondary" size="sm" onClick={() => setAdding(true)}>
              <Plus /> Add
            </Button>
          )}
        </div>
      </div>

      <Input
        type="search"
        aria-label="Search transcript"
        placeholder="Search Transcript"
        leadingIcon={<Search />}
        value={search}
        onChange={(event) => setSearch(event.target.value)}
        className="mb-3"
      />

      <div className="-me-2 min-h-0 flex-1 overflow-y-auto pe-2" aria-busy={lines.isFetching}>
        {lines.error && !lines.data ? (
          <ErrorState error={lines.error} onRetry={() => void lines.refetch()} />
        ) : !lines.data ? (
          <div className="space-y-3">
            {Array.from({ length: 4 }, (_, index) => (
              <Skeleton key={index} className="h-14 w-full" />
            ))}
          </div>
        ) : lines.data.items.length === 0 ? (
          <EmptyState
            icon={<FileText />}
            title={query ? `Nothing matches “${query}”` : 'No transcript yet'}
            description={
              query
                ? undefined
                : canManage
                  ? 'Add the transcript after the meeting.'
                  : 'The organizer adds it after the meeting.'
            }
          />
        ) : (
          <ol className="space-y-4">
            {lines.data.items.map((line) => (
              <li key={line.id} className="group">
                <div className="mb-1 flex items-center gap-2">
                  <span className="rounded-full border border-border px-2 py-0.5 text-[11px] text-muted tabular-nums">
                    {line.timestamp}
                  </span>
                  <Avatar name={line.speaker.name} src={line.speaker.avatar_url} size="xs" />
                  <span className="truncate text-xs font-medium">{line.speaker.name}</span>
                  {canManage && (
                    <Button
                      variant="ghost"
                      size="icon"
                      className="ms-auto size-6 text-muted opacity-0 group-focus-within:opacity-100 group-hover:opacity-100 hover:text-danger"
                      aria-label={`Delete line ${line.timestamp}`}
                      onClick={() => remove.mutate(line.id)}
                    >
                      <Trash2 className="size-3.5" />
                    </Button>
                  )}
                </div>
                <p className="text-sm leading-relaxed">{line.content}</p>
              </li>
            ))}
          </ol>
        )}
      </div>

      {canManage && <AddTranscriptModal meeting={meeting} open={adding} onOpenChange={setAdding} />}
    </Card>
  )
}

// ---------------------------------------------------------------------------
// Add transcript: paste "00:01 Name: what was said", one line each.
// ---------------------------------------------------------------------------

const LINE = /^\[?(\d{1,2}:\d{2}(?::\d{2})?)\]?\s+([^:]{1,150}):\s*(.+)$/

function parseTranscript(
  text: string,
  meeting: Meeting,
): { entries: TranscriptEntry[]; errors: number[] } {
  const byName = new Map(
    (meeting.participants ?? []).map((person) => [person.name.trim().toLowerCase(), person.id]),
  )
  const entries: TranscriptEntry[] = []
  const errors: number[] = []
  text.split('\n').forEach((raw, index) => {
    const line = raw.trim()
    if (!line) return
    const match = LINE.exec(line)
    if (!match) {
      errors.push(index + 1)
      return
    }
    const [, offset, name, content] = match
    const speakerId = byName.get(name!.trim().toLowerCase())
    entries.push({
      offset: offset!,
      content: content!.trim(),
      ...(speakerId ? { speaker_id: speakerId } : { speaker_name: name!.trim() }),
    })
  })
  return { entries, errors }
}

function AddTranscriptModal({
  meeting,
  open,
  onOpenChange,
}: {
  meeting: Meeting
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const [text, setText] = useState('')
  const [error, setError] = useState<string | null>(null)
  const add = useAddTranscript(meeting.id)

  const save = () => {
    const { entries, errors } = parseTranscript(text, meeting)
    if (errors.length > 0) {
      setError(
        `Line${errors.length > 1 ? 's' : ''} ${errors.slice(0, 5).join(', ')} ${
          errors.length > 1 ? "don't" : "doesn't"
        } look like “00:01 Name: text”.`,
      )
      return
    }
    if (entries.length === 0) return setError('Paste at least one line.')
    if (entries.length > 500) return setError('Up to 500 lines at a time.')
    setError(null)
    add.mutate(entries, {
      onSuccess: ({ message }) => {
        notify.success(message ?? 'Transcript saved.')
        setText('')
        onOpenChange(false)
      },
      onError: (failure) => setError(toApiError(failure).message),
    })
  }

  return (
    <Modal
      open={open}
      onOpenChange={(next) => !add.isPending && onOpenChange(next)}
      title="Add transcript"
      description="One line each: time, speaker, text. Speakers who are participants are linked to their account."
      size="lg"
      footer={
        <>
          <Button variant="secondary" onClick={() => onOpenChange(false)} disabled={add.isPending}>
            Cancel
          </Button>
          <Button onClick={save} loading={add.isPending} disabled={!text.trim()}>
            Save transcript
          </Button>
        </>
      }
    >
      {error && (
        <Alert tone="danger" className="mb-3">
          {error}
        </Alert>
      )}
      <Textarea
        rows={10}
        aria-label="Transcript"
        className="font-mono text-xs"
        placeholder={
          '00:01 Mohamed Salah: Good morning everyone.\n00:40 Alek Moen: Morning! I went through the new design…'
        }
        value={text}
        onChange={(event) => setText(event.target.value)}
      />
    </Modal>
  )
}
