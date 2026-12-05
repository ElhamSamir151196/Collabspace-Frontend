/** App\Enums\AiModule — the workspace data the admin lets the AI read. */
export type AiModule = 'projects' | 'tasks' | 'teams' | 'meetings' | 'reports' | 'files'

/** GET /ai/status */
export interface AiStatus {
  enabled: boolean
  allowed_modules: AiModule[]
}

/** POST /ai/ask — one-shot question, not stored. */
export interface AskAiBody {
  question: string
  project_id?: number
}

export interface AskAiAnswer {
  answer: string
  model: string
}

/** AiMessageResource */
export interface AiMessage {
  id: number
  role: 'user' | 'assistant'
  content: string
  /** The model that wrote an answer (null for questions). */
  model: string | null
  created_at: string | null
}

/** AiConversationResource — a saved chat with the assistant (only its owner sees it). */
export interface AiConversation {
  id: number
  /** "New chat" until the first question names it. */
  title: string
  last_message?: { role: AiMessage['role']; content: string } | null
  messages?: AiMessage[]
  last_message_at: string | null
  created_at: string | null
}

/** POST /ai/conversations/{id}/messages answers with both sides of the turn. */
export interface AiTurn {
  question: AiMessage
  answer: AiMessage
}
