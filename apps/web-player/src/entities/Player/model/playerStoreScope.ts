'use client'

import { createContext } from 'react'
import { createStore, type StoreApi } from 'zustand'
import { createPlayerState } from './playerStore.actions'
import type { PlayerState } from './playerStore.types'

/**
 * Swaps the player store a subtree reads through `usePlayerStore`. A showcase (the landing's
 * demo blocks) renders inside it with a store of its own, so its demo track never reaches the
 * listener's real player, its persisted session or Bitrate Connect. Outside it the global store
 * is used, and the static `usePlayerStore.getState()` always means the global one.
 */
export const PlayerStoreScope = createContext<StoreApi<PlayerState> | null>(
  null,
)

export type CreateScopedPlayerStoreInput = {
  /** State the store starts from, over the player's defaults. */
  initial?: Partial<PlayerState>
}

/** A player store of its own, seeded with `initial`, for a `PlayerStoreScope`. */
export const createScopedPlayerStore = ({
  initial = {},
}: CreateScopedPlayerStoreInput = {}): StoreApi<PlayerState> => {
  const store = createStore<PlayerState>()(createPlayerState)
  store.setState(initial)
  return store
}
