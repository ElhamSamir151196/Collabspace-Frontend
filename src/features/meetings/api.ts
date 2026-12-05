import { api } from '@/lib/api'
import { toFormData } from '@/lib/api/form-data'
import type {
  Meeting,
  MeetingCreateValues,
  MeetingListParams,
  MeetingNote,
  MeetingNoteType,
  MeetingParticipant,
  MeetingResponse,
  MeetingScheduleValues,
  MeetingSummary,
  MeetingTranscript,
  MeetingUpdateValues,
  TranscriptParams,
} from './types'

/** One line of POST /meetings/{id}/transcripts. `offset`: seconds, "mm:ss" or "h:mm:ss". */
export interface TranscriptEntry {
  speaker_id?: number | null
  speaker_name?: string | null
  offset: string
  content: string
  language?: string | null
}

export const meetingsApi = {
  /** Not paginated (calendar ranges); max 500. */
  list: (params: MeetingListParams = {}) => api.get<Meeting[]>('/meetings', params),

  get: (id: number) => api.get<Meeting>(`/meetings/${id}`),

  /** Project managers / admins. Multipart only when a cover image is attached. */
  create: ({ cover, ...values }: MeetingCreateValues) =>
    cover
      ? api.post<Meeting>('/meetings', toFormData({ ...values, cover }))
      : api.post<Meeting>('/meetings', values),

  update: (id: number, values: MeetingUpdateValues) => api.put<Meeting>(`/meetings/${id}`, values),

  reschedule: (id: number, values: MeetingScheduleValues) =>
    api.patch<Meeting>(`/meetings/${id}/reschedule`, values),

  cancel: (id: number) => api.patch<Meeting>(`/meetings/${id}/cancel`),

  delete: (id: number) => api.delete(`/meetings/${id}`),

  /** Accept / decline the invitation (participants only). */
  respond: (id: number, status: MeetingResponse) =>
    api.patch<Meeting>(`/meetings/${id}/attendance`, { status }),

  /** Marks me as attended; refused before (start − 15 min), after the end, or without a link. */
  join: (id: number) => api.post<Meeting>(`/meetings/${id}/join`),

  updateCover: (id: number, cover: File) =>
    api.post<Meeting>(`/meetings/${id}/cover`, toFormData({ cover })),

  deleteCover: (id: number) => api.delete<Meeting>(`/meetings/${id}/cover`),

  addParticipants: (id: number, userIds: number[]) =>
    api.post<MeetingParticipant[]>(`/meetings/${id}/participants`, { user_ids: userIds }),

  removeParticipant: (id: number, userId: number) =>
    api.delete(`/meetings/${id}/participants/${userId}`),

  /** Lines in time order; `meta.languages` lists the languages that exist. */
  transcripts: (id: number, params: TranscriptParams = {}) =>
    api.list<MeetingTranscript>(`/meetings/${id}/transcripts`, params),

  addTranscript: (id: number, entries: TranscriptEntry[]) =>
    api.post<MeetingTranscript[]>(`/meetings/${id}/transcripts`, { entries }),

  deleteTranscript: (id: number, lineId: number) =>
    api.delete(`/meetings/${id}/transcripts/${lineId}`),

  notes: (id: number, type?: MeetingNoteType) =>
    api.get<MeetingNote[]>(`/meetings/${id}/notes`, { type }),

  addNote: (id: number, type: MeetingNoteType, body: string) =>
    api.post<MeetingNote>(`/meetings/${id}/notes`, { type, body }),

  updateNote: (id: number, noteId: number, body: string) =>
    api.put<MeetingNote>(`/meetings/${id}/notes/${noteId}`, { body }),

  deleteNote: (id: number, noteId: number) => api.delete(`/meetings/${id}/notes/${noteId}`),

  /** null until it has been generated. */
  summary: (id: number) => api.get<MeetingSummary | null>(`/meetings/${id}/summary`),

  /** Calls the AI (throttled); needs a transcript, notes or a description. */
  generateSummary: (id: number) => api.post<MeetingSummary>(`/meetings/${id}/summary`),
}
