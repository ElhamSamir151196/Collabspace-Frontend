import { useState } from 'react'
import { cn } from '@/lib/utils'

const SIZES = {
  xs: 'size-6 text-[10px]',
  sm: 'size-8 text-xs',
  md: 'size-10 text-sm',
  lg: 'size-14 text-base',
  xl: 'size-20 text-xl',
} as const

export type AvatarSize = keyof typeof SIZES

// Soft background colors for initials, picked from the name so a person keeps the same color.
const FALLBACK_COLORS = [
  'bg-primary-soft text-primary',
  'bg-success-soft text-success',
  'bg-warning-soft text-warning',
  'bg-danger-soft text-danger',
  'bg-column-in-review text-secondary',
] as const

function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  const first = parts[0]?.[0] ?? '?'
  const last = parts.length > 1 ? (parts[parts.length - 1]?.[0] ?? '') : ''
  return (first + last).toUpperCase()
}

function colorOf(name: string): string {
  let hash = 0
  for (const char of name) hash = (hash * 31 + char.charCodeAt(0)) | 0
  return FALLBACK_COLORS[Math.abs(hash) % FALLBACK_COLORS.length]!
}

export interface AvatarProps {
  name: string
  src?: string | null
  size?: AvatarSize
  /** Green dot for online users (presence channel). */
  online?: boolean
  className?: string
}

/** Photo, or initials when there is no photo or it fails to load. */
export function Avatar({ name, src, size = 'sm', online, className }: AvatarProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null)
  const showImage = Boolean(src) && failedSrc !== src

  return (
    <span className={cn('relative inline-flex shrink-0', className)}>
      {showImage ? (
        <img
          src={src ?? undefined}
          alt={name}
          onError={() => setFailedSrc(src ?? null)}
          className={cn('rounded-full object-cover ring-2 ring-surface', SIZES[size])}
        />
      ) : (
        <span
          role="img"
          aria-label={name}
          className={cn(
            'inline-flex items-center justify-center rounded-full font-semibold ring-2 ring-surface',
            SIZES[size],
            colorOf(name),
          )}
        >
          {initialsOf(name)}
        </span>
      )}
      {online !== undefined && (
        <span
          aria-label={online ? 'Online' : 'Offline'}
          className={cn(
            'absolute end-0 bottom-0 size-2.5 rounded-full ring-2 ring-surface',
            online ? 'bg-success' : 'bg-subtle',
          )}
        />
      )}
    </span>
  )
}

export interface AvatarGroupProps {
  people: { id: number | string; name: string; avatar_url?: string | null }[]
  /** How many avatars to show before the "+N" bubble. */
  max?: number
  size?: AvatarSize
  className?: string
}

/** Overlapping avatars with a "+3" counter (task cards, meetings). */
export function AvatarGroup({ people, max = 3, size = 'xs', className }: AvatarGroupProps) {
  const visible = people.slice(0, max)
  const hidden = people.length - visible.length

  return (
    <div className={cn('flex items-center -space-x-2', className)}>
      {visible.map((person) => (
        <Avatar key={person.id} name={person.name} src={person.avatar_url} size={size} />
      ))}
      {hidden > 0 && (
        <span
          className={cn(
            'inline-flex items-center justify-center rounded-full bg-surface-muted font-medium text-muted ring-2 ring-surface',
            SIZES[size],
          )}
          aria-label={`${hidden} more`}
        >
          +{hidden}
        </span>
      )}
    </div>
  )
}
