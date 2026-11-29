/** `GET /health` → data (HealthController). When a check is down the API answers 503 instead. */
export interface HealthStatus {
  status: 'ok'
  version: string
  checks: Record<string, 'up' | 'down'>
}
