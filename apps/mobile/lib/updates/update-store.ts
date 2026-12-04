import { create } from 'zustand'

import type { UpdateOffer } from './find-update'
import { checkForUpdate, downloadUpdate, installUpdate } from './installer'

type UpdateStatus =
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

/** `manual` checks answer in Profile; `background` ones speak up only for a new version. */
type UpdateCheck = 'manual' | 'background'

type UpdateState = {
  status: UpdateStatus
  offer: UpdateOffer | null
  /** Downloaded percent; `null` until the server says how large the package is. */
  progress: number | null
  packageUri: string | null
  /** "Later" was pressed for the offered version. */
  dismissed: boolean
  check: (kind: UpdateCheck) => Promise<void>
  download: () => Promise<void>
  install: () => Promise<void>
  dismiss: () => void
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

/** An in-app update from the first check to the system installer; the desktop app's flow. */
export const useUpdateStore = create<UpdateState>()((set, get) => ({
  status: 'idle',
  offer: null,
  progress: null,
  packageUri: null,
  dismissed: false,

  check: async (kind) => {
    const { status, offer: offered, dismissed } = get()
    if (UNDER_WAY.includes(status)) return
    const manual = kind === 'manual'
    if (manual) set({ status: 'checking' })
    /* The listener may start the download while this check is still on its way. */
    const superseded = () => get().status !== (manual ? 'checking' : status)

    try {
      const offer = await checkForUpdate()
      if (superseded()) return
      if (!offer) return set({ status: manual ? 'up-to-date' : 'idle', offer })
      set({ status: 'available', offer, dismissed: !manual && dismissed && offer.version === offered?.version })
    } catch {
      if (superseded()) return
      if (manual) set({ status: 'check-failed' })
      else if (status !== 'available') set({ status: 'idle' })
    }
  },

  download: async () => {
    const { offer } = get()
    if (!offer) return
    set({ status: 'downloading', progress: null, dismissed: false })
    try {
      const packageUri = await downloadUpdate(offer.url, (progress) => set({ progress }))
      set({ status: 'ready', packageUri })
    } catch {
      set({ status: 'download-failed' })
    }
  },

  install: async () => {
    const { packageUri } = get()
    if (!packageUri) return
    set({ status: 'installing' })
    try {
      await installUpdate(packageUri)
      set({ status: 'ready' })
    } catch {
      set({ status: 'install-failed' })
    }
  },

  dismiss: () => set({ dismissed: true }),
}))
