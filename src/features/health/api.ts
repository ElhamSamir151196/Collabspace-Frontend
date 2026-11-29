import { api } from '@/lib/api'
import type { HealthStatus } from './types'

export const healthApi = {
  get: () => api.get<HealthStatus>('/health', undefined, { silent: true }),
}
