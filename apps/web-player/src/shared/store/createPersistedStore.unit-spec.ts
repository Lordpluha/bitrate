import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { createJSONStorage, type StateStorage } from 'zustand/middleware'

import {
  type CreatePersistedStoreInput,
  createPersistedStore,
} from '@/shared/store/createPersistedStore'

type CounterState = {
  count: number
  increment: () => void
}

const counter = (): CreatePersistedStoreInput<CounterState> => ({
  name: 'test-counter',
  initializer: (set) => ({
    count: 0,
    increment: () => set((state) => ({ count: state.count + 1 })),
  }),
})

const memoryStorage = (entries: Map<string, string>): StateStorage => ({
  getItem: (key) => entries.get(key) ?? null,
  setItem: (key, value) => {
    entries.set(key, value)
  },
  removeItem: (key) => {
    entries.delete(key)
  },
})

describe('createPersistedStore', () => {
  beforeEach(() => {
    window.localStorage.clear()
  })

  afterEach(() => {
    window.localStorage.clear()
  })

  it('creates a usable Zustand store', () => {
    const useCounterStore = createPersistedStore<CounterState>(counter())

    useCounterStore.getState().increment()

    expect(useCounterStore.getState().count).toBe(1)
  })

  it('keeps a store without persist options out of storage', () => {
    const useCounterStore = createPersistedStore<CounterState>(counter())

    useCounterStore.getState().increment()

    expect(window.localStorage.length).toBe(0)
  })

  it('writes the persisted slice under the given key', () => {
    const entries = new Map<string, string>()
    const useCounterStore = createPersistedStore<
      CounterState,
      Pick<CounterState, 'count'>
    >({
      ...counter(),
      persist: {
        name: 'counter-key',
        storage: createJSONStorage(() => memoryStorage(entries)),
        partialize: ({ count }) => ({ count }),
      },
    })

    useCounterStore.getState().increment()

    expect(JSON.parse(entries.get('counter-key') ?? 'null')).toEqual({
      state: { count: 1 },
      version: 0,
    })
  })

  it('restores the persisted slice into a new store', () => {
    const entries = new Map([
      ['counter-key', JSON.stringify({ state: { count: 7 }, version: 0 })],
    ])
    const useCounterStore = createPersistedStore<CounterState>({
      ...counter(),
      persist: {
        name: 'counter-key',
        storage: createJSONStorage(() => memoryStorage(entries)),
      },
    })

    expect(useCounterStore.getState().count).toBe(7)
  })
})
