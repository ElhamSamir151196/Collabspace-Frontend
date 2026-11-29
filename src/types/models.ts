import type { AvailabilityStatus } from '@/features/auth/types'
import type { EnumValue, IsoDate, IsoDateTime } from './api'

/**
 * Shapes shared by several features (dashboard, projects, tasks, files, meetings ...),
 * written from the backend API Resources (app/Http/Resources/V1).
 */

/** App\Enums\TaskStatus — `pending` is shown as "To-do". */
export type TaskStatus = 'pending' | 'in_progress' | 'in_review' | 'completed'

/** App\Enums\Priority (tasks and projects). */
export type Priority = 'low' | 'medium' | 'high' | 'critical'

/** App\Enums\ProjectStatus */
export type ProjectStatus = 'pending' | 'in_progress' | 'on_hold' | 'completed' | 'cancelled'

/** App\Enums\MeetingStatus */
export type MeetingStatus = 'scheduled' | 'cancelled' | 'completed'

/** Meeting `state`, computed from the times and the status. */
export type MeetingState = 'upcoming' | 'live' | 'ended' | 'cancelled'

/** App\Enums\FileType */
export type FileType =
  'image' | 'document' | 'spreadsheet' | 'presentation' | 'design' | 'code' | 'archive' | 'other'

/** UserSummaryResource — the small user card used inside other resources. */
export interface UserSummary {
  id: number
  name: string
  avatar_url: string | null
  job_title: string | null
  availability_status: EnumValue<AvailabilityStatus> | null
  last_seen_at: IsoDateTime | null
}

/** `{ id, slug, name }` of a project, as embedded in tasks, files and meetings. */
export interface ProjectRef {
  id: number
  slug: string
  name: string
}

/** `{ id, name, color }` of a team, as embedded in tasks. */
export interface TeamRef {
  id: number
  name: string
  color: string | null
}

/** TaskResource */
export interface Task {
  id: number
  title: string
  description: string | null
  status: EnumValue<TaskStatus>
  priority: EnumValue<Priority>
  progress: number
  position: number
  start_date: IsoDate | null
  due_date: IsoDate | null
  is_overdue: boolean
  completed_at: IsoDateTime | null
  project?: ProjectRef
  team?: TeamRef
  reviewer?: UserSummary | null
  assignees?: UserSummary[]
  attachments_count?: number
  created_by?: UserSummary | null
  /** What the signed-in user may do with this task (present when the project is loaded). */
  can?: {
    update: boolean
    delete: boolean
    move: boolean
    complete: boolean
    update_progress: boolean
  }
  created_at: IsoDateTime | null
  updated_at: IsoDateTime | null
}

/** AttachmentResource — a file on a project, a task or a chat message. */
export interface Attachment {
  id: number
  name: string
  extension: string | null
  type: EnumValue<FileType>
  mime_type: string | null
  size: number
  size_human: string
  source: { type: 'project' | 'task' | 'message'; id: number; title?: string | null }
  project?: ProjectRef | null
  uploaded_by?: UserSummary | null
  /** Signed link, valid 30 minutes; always downloads. */
  download_url: string
  /** Signed inline link for images and PDFs, otherwise null. */
  preview_url: string | null
  can?: { delete: boolean }
  created_at: IsoDateTime | null
}

/** App\Enums\AttendanceStatus */
export type AttendanceStatus = 'invited' | 'accepted' | 'declined' | 'attended'

/** MeetingParticipantResource */
export interface MeetingParticipant extends UserSummary {
  attendance_status: EnumValue<AttendanceStatus>
  responded_at: IsoDateTime | null
  joined_at: IsoDateTime | null
}

/** MeetingResource */
export interface Meeting {
  id: number
  title: string
  description: string | null
  project?: ProjectRef
  start_at: IsoDateTime
  end_at: IsoDateTime
  date: IsoDate
  /** "14:00" */
  start_time: string
  end_time: string
  duration_minutes: number
  meeting_link: string | null
  cover_url: string | null
  status: EnumValue<MeetingStatus>
  state: MeetingState
  cancelled_at: IsoDateTime | null
  created_by?: UserSummary | null
  participants?: MeetingParticipant[]
  participants_count?: number
  transcripts_count?: number
  notes_count?: number
  my_attendance?: {
    status: EnumValue<AttendanceStatus>
    joined_at: IsoDateTime | null
  } | null
  can?: {
    update: boolean
    manage_participants: boolean
    manage_content: boolean
    join: boolean
    add_note: boolean
  }
  created_at: IsoDateTime | null
}
