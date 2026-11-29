import { z } from 'zod'

/**
 * Typed, validated access to the VITE_* variables.
 * The app fails fast at startup when a required one is missing or malformed.
 * Variables used by later features (Google, Reverb) are optional until those features land.
 */
const schema = z.object({
  VITE_API_URL: z.url(),
  VITE_BROADCAST_AUTH_URL: z.url().optional(),
  VITE_GOOGLE_CLIENT_ID: z.string().optional(),
  VITE_REVERB_APP_KEY: z.string().optional(),
  VITE_REVERB_HOST: z.string().optional(),
  VITE_REVERB_PORT: z.coerce.number().int().positive().optional(),
  VITE_REVERB_SCHEME: z.enum(['http', 'https']).optional(),
})

// Empty strings in .env mean "not set".
const raw = Object.fromEntries(Object.entries(import.meta.env).filter(([, value]) => value !== ''))

const parsed = schema.safeParse(raw)

if (!parsed.success) {
  throw new Error(`Invalid environment variables:\n${z.prettifyError(parsed.error)}`)
}

export const env = {
  ...parsed.data,
  /** Without a trailing slash. */
  VITE_API_URL: parsed.data.VITE_API_URL.replace(/\/+$/, ''),
  isDev: import.meta.env.DEV,
} as const
