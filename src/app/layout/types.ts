/** What the layout needs to show the signed-in user (filled from /auth/me in Phase 2). */
export interface LayoutUser {
  name: string
  job_title: string | null
  avatar_url: string | null
  isAdmin: boolean
}
