import {
  keepPreviousData,
  useMutation,
  useMutationState,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import type { QueryClient } from '@tanstack/react-query'
import { dashboardKeys } from '@/features/dashboard/hooks'
import type { ApiResult } from '@/lib/api'
import { meetingsApi } from './api'
import type { TranscriptEntry } from './api'
import type {
  Meeting,
  MeetingCreateValues,
  MeetingListParams,
  MeetingNote,
  MeetingNoteType,
  MeetingResponse,
  MeetingScheduleValues,
  MeetingUpdateValues,
  TranscriptParams,
} from './types'

export const meetingKeys = {
  all: ['meetings'] as const,
  lists: () => [...meetingKeys.all, 'list'] as const,
  list: (params: MeetingListParams) => [...meetingKeys.lists(), params] as const,
  detail: (id: number) => [...meetingKeys.all, 'detail', id] as const,
  notes: (id: number) => [...meetingKeys.detail(id), 'notes'] as const,
  transcripts: (id: number, params: TranscriptParams = {}) =>
    [...meetingKeys.detail(id), 'transcripts', params] as const,
  summary: (id: number) => [...meetingKeys.detail(id), 'summary'] as const,
  /** Mutation key of "delete this meeting". */
  deletion: (id: number) => [...meetingKeys.all, 'delete', id] as const,
}

/** True once this meeting was deleted here: don't ask the API for it again (404). */
export function useMeetingDeleted(id: number): boolean {
  return (
    useMutationState({
      filters: { mutationKey: meetingKeys.deletion(id), status: 'success' },
    }).length > 0
  )
}

// ---------------------------------------------------------------------------
// Queries
// ---------------------------------------------------------------------------

export function useMeetings(params: MeetingListParams) {
  return useQuery({
    queryKey: meetingKeys.list(params),
    queryFn: () => meetingsApi.list(params),
    // Keep the old week on screen while the next one loads.
    placeholderData: keepPreviousData,
    // "live" / "ended" come from the API's clock: refresh now and then.
    refetchInterval: 5 * 60_000,
  })
}

export function useMeeting(id: number) {
  const deleted = useMeetingDeleted(id)
  return useQuery({
    queryKey: meetingKeys.detail(id),
    queryFn: () => meetingsApi.get(id),
    enabled: id > 0 && !deleted,
    refetchInterval: 5 * 60_000,
  })
}

export function useMeetingNotes(id: number) {
  return useQuery({
    queryKey: meetingKeys.notes(id),
    queryFn: () => meetingsApi.notes(id),
  })
}

export function useMeetingTranscripts(id: number, params: TranscriptParams) {
  return useQuery({
    queryKey: meetingKeys.transcripts(id, params),
    queryFn: () => meetingsApi.transcripts(id, params),
    placeholderData: keepPreviousData,
  })
}

export function useMeetingSummary(id: number, enabled = true) {
  return useQuery({
    queryKey: meetingKeys.summary(id),
    queryFn: () => meetingsApi.summary(id),
    enabled,
  })
}

// ---------------------------------------------------------------------------
// Cache helpers
// ---------------------------------------------------------------------------

/** The calendar and the dashboard ("Upcoming meetings") are stale after any change. */
function invalidateLists(client: QueryClient) {
  void client.invalidateQueries({ queryKey: meetingKeys.lists() })
  void client.invalidateQueries({ queryKey: dashboardKeys.all })
}

/** For endpoints that answer with the whole meeting: show it at once, then refresh the lists. */
function useMeetingMutation<V>(
  request: (values: V) => Promise<ApiResult<Meeting>>,
  options: { refreshSummary?: boolean } = {},
) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: request,
    onSuccess: ({ data }) => {
      client.setQueryData(meetingKeys.detail(data.id), data)
      invalidateLists(client)
      if (options.refreshSummary) {
        void client.invalidateQueries({ queryKey: meetingKeys.summary(data.id) })
      }
    },
  })
}

// ---------------------------------------------------------------------------
// Meeting mutations
// ---------------------------------------------------------------------------

export function useCreateMeeting() {
  return useMeetingMutation((values: MeetingCreateValues) => meetingsApi.create(values))
}

export function useUpdateMeeting(id: number) {
  return useMeetingMutation((values: MeetingUpdateValues) => meetingsApi.update(id, values))
}

export function useRescheduleMeeting(id: number) {
  return useMeetingMutation((values: MeetingScheduleValues) => meetingsApi.reschedule(id, values))
}

export function useCancelMeeting(id: number) {
  return useMeetingMutation(() => meetingsApi.cancel(id))
}

export function useRespondToMeeting(id: number) {
  return useMeetingMutation((status: MeetingResponse) => meetingsApi.respond(id, status))
}

export function useJoinMeeting() {
  return useMeetingMutation((id: number) => meetingsApi.join(id))
}

export function useUpdateMeetingCover(id: number) {
  return useMeetingMutation((cover: File) => meetingsApi.updateCover(id, cover))
}

export function useDeleteMeetingCover(id: number) {
  return useMeetingMutation(() => meetingsApi.deleteCover(id))
}

export function useDeleteMeeting(id: number) {
  const client = useQueryClient()
  return useMutation({
    mutationKey: meetingKeys.deletion(id),
    mutationFn: () => meetingsApi.delete(id),
    onSuccess: () => {
      // Drop the deleted meeting; useMeeting stops fetching it (useMeetingDeleted).
      client.removeQueries({ queryKey: meetingKeys.detail(id) })
      invalidateLists(client)
    },
  })
}

/** Participants answer with the new list, not the meeting: reload the meeting. */
function useParticipantMutation<V, R>(id: number, request: (values: V) => Promise<R>) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: request,
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: meetingKeys.detail(id), exact: true })
      invalidateLists(client)
    },
  })
}

export function useAddMeetingParticipants(id: number) {
  return useParticipantMutation(id, (userIds: number[]) => meetingsApi.addParticipants(id, userIds))
}

export function useRemoveMeetingParticipant(id: number) {
  return useParticipantMutation(id, (userId: number) => meetingsApi.removeParticipant(id, userId))
}

// ---------------------------------------------------------------------------
// Notes & comments, transcript, AI summary
// ---------------------------------------------------------------------------

/** Notes change the counts on the meeting too. */
function useNotesRefresh(id: number) {
  const client = useQueryClient()
  return () => {
    void client.invalidateQueries({ queryKey: meetingKeys.notes(id) })
    void client.invalidateQueries({ queryKey: meetingKeys.detail(id), exact: true })
  }
}

export function useAddMeetingNote(id: number) {
  const refresh = useNotesRefresh(id)
  return useMutation({
    mutationFn: ({ type, body }: { type: MeetingNoteType; body: string }) =>
      meetingsApi.addNote(id, type, body),
    onSuccess: refresh,
  })
}

export function useUpdateMeetingNote(id: number) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: ({ note, body }: { note: MeetingNote; body: string }) =>
      meetingsApi.updateNote(id, note.id, body),
    onSuccess: ({ data }) =>
      client.setQueryData<MeetingNote[]>(meetingKeys.notes(id), (notes) =>
        notes?.map((note) => (note.id === data.id ? data : note)),
      ),
  })
}

export function useDeleteMeetingNote(id: number) {
  const refresh = useNotesRefresh(id)
  return useMutation({
    mutationFn: (note: MeetingNote) => meetingsApi.deleteNote(id, note.id),
    onSuccess: refresh,
  })
}

function useTranscriptRefresh(id: number) {
  const client = useQueryClient()
  return () => {
    void client.invalidateQueries({ queryKey: [...meetingKeys.detail(id), 'transcripts'] })
    void client.invalidateQueries({ queryKey: meetingKeys.detail(id), exact: true })
  }
}

export function useAddTranscript(id: number) {
  const refresh = useTranscriptRefresh(id)
  return useMutation({
    mutationFn: (entries: TranscriptEntry[]) => meetingsApi.addTranscript(id, entries),
    onSuccess: refresh,
  })
}

export function useDeleteTranscriptLine(id: number) {
  const refresh = useTranscriptRefresh(id)
  return useMutation({
    mutationFn: (lineId: number) => meetingsApi.deleteTranscript(id, lineId),
    onSuccess: refresh,
  })
}

export function useGenerateMeetingSummary(id: number) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: () => meetingsApi.generateSummary(id),
    onSuccess: ({ data }) => client.setQueryData(meetingKeys.summary(id), data),
  })
}
