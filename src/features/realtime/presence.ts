import { create } from 'zustand'

interface PresenceState {
  /** Ids of the users connected right now (presence channel "online"). */
  online: Set<number>
  setAll: (ids: number[]) => void
  join: (id: number) => void
  leave: (id: number) => void
  clear: () => void
}

/** Who is online, kept up to date by the presence channel (see app/RealtimeBridge). */
export const usePresenceStore = create<PresenceState>()((set) => ({
  online: new Set(),
  setAll: (ids) => set({ online: new Set(ids) }),
  join: (id) => set((state) => ({ online: new Set(state.online).add(id) })),
  leave: (id) =>
    set((state) => {
      const next = new Set(state.online)
      next.delete(id)
      return { online: next }
    }),
  clear: () => set({ online: new Set() }),
}))

/** Whether a user is online (green dot on avatars). */
export function useIsOnline(userId: number | undefined): boolean {
  return usePresenceStore((state) => (userId === undefined ? false : state.online.has(userId)))
}
