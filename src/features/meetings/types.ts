import type { EnumValue, IsoDate, IsoDateTime } from '@/types/api'
import type {
  AttendanceStatus,
  Meeting,
  MeetingParticipant,
  MeetingState,
  MeetingStatus,
  UserSummary,
} from '@/types/models'

export type { AttendanceStatus, Meeting, MeetingParticipant, MeetingState, MeetingStatus }

/**
 * GET /meetings — not paginated; meetings overlapping [from, to] (both "Y-m-d").
 * Without from / to / upcoming the API answers with the current week.
 */
export interface MeetingListParams {
  from?: IsoDate
  to?: IsoDate
  /** Not finished yet, not cancelled. */
  upcoming?: boolean
  project_id?: number
  /** Only meetings I'm invited to. */
  mine?: boolean
  status?: MeetingStatus
  search?: string
  /** Max 500 (default 200). */
  limit?: number
}

/**
 * Date and times are read in the API's time zone (APP_TIMEZONE).
 * Send `end_time` or `duration_minutes` (5–720).
 */
export interface MeetingScheduleValues {
  date: IsoDate
  /** "14:00" */
  start_time: string
  end_time?: string | null
  duration_minutes?: number | null
}

/** POST /meetings (multipart when a cover is attached). Project managers / admins. */
export interface MeetingCreateValues extends MeetingScheduleValues {
  project_id: number
  title: string
  description?: string | null
  meeting_link?: string | null
  /** Project members. */
  participant_ids?: number[]
  cover?: File | null
}

/** PUT /meetings/{id} — the schedule changes through /reschedule. */
export interface MeetingUpdateValues {
  title?: string
  description?: string | null
  meeting_link?: string | null
}

/** PATCH /meetings/{id}/attendance */
export type MeetingResponse = Extract<AttendanceStatus, 'accepted' | 'declined'>

/** App\Enums\MeetingNoteType */
export type MeetingNoteType = 'note' | 'comment'

/** MeetingNoteResource */
export interface MeetingNote {
  id: number
  type: EnumValue<MeetingNoteType>
  body: string
  author: UserSummary | null
  is_edited: boolean
  can?: { update: boolean; delete: boolean }
  created_at: IsoDateTime | null
}

/** MeetingTranscriptResource */
export interface MeetingTranscript {
  id: number
  /** "01:23" (or "1:02:03") from the start of the meeting. */
  timestamp: string
  offset_seconds: number
  speaker: { id: number | null; name: string; avatar_url?: string | null }
  content: string
  language: string | null
}

export interface TranscriptParams {
  search?: string
  language?: string
}

/** MeetingSummaryResource — null until someone generates it. */
export interface MeetingSummary {
  meeting_id: number
  summary: string
  key_points: string[] | null
  decisions: string[] | null
  /** `owner` is a name when the AI could tell who is responsible. */
  action_items: { task: string; owner: string | null }[] | null
  risks: string[] | null
  next_steps: string[] | null
  model: string | null
  generated_by?: UserSummary | null
  generated_at: IsoDateTime | null
}
