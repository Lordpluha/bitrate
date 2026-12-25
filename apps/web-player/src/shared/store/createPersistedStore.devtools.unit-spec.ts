import { afterEach, describe, expect, it, vi } from 'vitest'
import { createJSONStorage, type StateStorage } from 'zustand/middleware'

import { createPersistedStore } from '@/shared/store/createPersistedStore'

type FlagState = { on: boolean }

const memoryStorage: StateStorage = {
  getItem: () => null,
  setItem: () => undefined,
  removeItem: () => undefined,
}

/** Stands in for the Redux DevTools browser extension. */
const installDevtoolsExtension = () => {
  const connect = vi.fn(() => ({
    init: vi.fn(),
    send: vi.fn(),
    subscribe: vi.fn(() => () => undefined),
  }))
  vi.stubGlobal('__REDUX_DEVTOOLS_EXTENSION__', { connect })
  return connect
}

type StoreKind = 'plain' | 'persisted'

const createFlagStore = (kind: StoreKind) =>
  createPersistedStore<FlagState>({
    name: `flags-${kind}`,
    initializer: () => ({ on: false }),
    persist:
      kind === 'persisted'
        ? {
            name: 'flags-key',
            storage: createJSONStorage(() => memoryStorage),
          }
        : undefined,
  })

describe.each<StoreKind>(['plain', 'persisted'])(
  'createPersistedStore devtools (%s)',
  (kind) => {
    afterEach(() => {
      vi.unstubAllGlobals()
      vi.unstubAllEnvs()
    })

    it('connects to Redux DevTools under the store name in development', () => {
      vi.stubEnv('NODE_ENV', 'development')
      const connect = installDevtoolsExtension()

      createFlagStore(kind)

      expect(connect).toHaveBeenCalledTimes(1)
      expect(connect).toHaveBeenCalledWith(
        expect.objectContaining({ name: `flags-${kind}` }),
      )
    })

    it('stays disconnected outside development', () => {
      vi.stubEnv('NODE_ENV', 'test')
      const connect = installDevtoolsExtension()

      createFlagStore(kind)

      expect(connect).not.toHaveBeenCalled()
    })
  },
)
