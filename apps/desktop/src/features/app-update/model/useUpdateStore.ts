import { create } from 'zustand'
import { checkForUpdate, downloadUpdate, installUpdate } from '@/shared/native/updateCommands'

export type UpdateStatus =
  | 'idle'
  | 'checking'
  | 'up-to-date'
  | 'check-failed'
  | 'available'
  | 'downloading'
  | 'download-failed'
  | 'ready'
  | 'installing'
  | 'install-failed'

/** `manual` checks answer in Settings; `background` ones speak up only for a new version. */
export type UpdateCheck = 'manual' | 'background'

export type UpdateState = {
  status: UpdateStatus
  /** The newer version on offer. */
  version: string | null
  /** Downloaded percent; `null` until the server says how large the package is. */
  progress: number | null
  /** "Later" was pressed for `version`. */
  dismissed: boolean
  check: (kind: UpdateCheck) => Promise<void>
  download: () => Promise<void>
  install: () => Promise<void>
  dismiss: () => void
  setProgress: (percent: number) => void
}

/** Once the listener agreed to an update, a new check must not take it away. */
const UNDER_WAY: readonly UpdateStatus[] = [
  'checking',
  'downloading',
  'download-failed',
  'ready',
  'installing',
  'install-failed',
]

/** An in-app update from the first check to the restart. */
export const useUpdateStore = create<UpdateState>((set, get) => ({
  status: 'idle',
  version: null,
  progress: null,
  dismissed: false,
  check: async (kind) => {
    const { status, version: offered, dismissed } = get()
    if (UNDER_WAY.includes(status)) return
    const manual = kind === 'manual'
    if (manual) set({ status: 'checking' })
    /* The listener may start the download while this check is still on its way. */
    const superseded = () => get().status !== (manual ? 'checking' : status)
    try {
      const version = await checkForUpdate()
      if (superseded()) return
      set(
        version
          ? {
              status: 'available',
              version,
              dismissed: !manual && dismissed && version === offered,
            }
          : { status: manual ? 'up-to-date' : 'idle', version: null },
      )
    } catch {
      if (superseded()) return
      if (manual) set({ status: 'check-failed' })
      else if (status !== 'available') set({ status: 'idle' })
    }
  },
  download: async () => {
    set({ status: 'downloading', progress: null, dismissed: false })
    try {
      await downloadUpdate()
      set({ status: 'ready' })
    } catch {
      set({ status: 'download-failed' })
    }
  },
  install: async () => {
    set({ status: 'installing' })
    try {
      await installUpdate()
    } catch {
      set({ status: 'install-failed' })
    }
  },
  dismiss: () => set({ dismissed: true }),
  setProgress: (progress) => set({ progress }),
}))
