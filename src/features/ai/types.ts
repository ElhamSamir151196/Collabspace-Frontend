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
