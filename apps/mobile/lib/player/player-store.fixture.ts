import type { PlayableTrack } from '@/lib/catalog/playable-track'

export const track = (id: string, artistName: string | null = 'nova'): PlayableTrack => ({
  id,
  title: `Track ${id}`,
  artistName,
  artistId: 'a1',
  coverUrl: null,
  durationSec: 180,
})

export const queue = [track('1'), track('2'), track('3')]

export const flush = () => new Promise((resolve) => setImmediate(resolve))

export type Deferred<T> = {
  promise: Promise<T>
  resolve: (value: T) => void
  reject: (reason: unknown) => void
}

export function deferred<T>(): Deferred<T> {
  let resolve: (value: T) => void = () => undefined
  let reject: (reason: unknown) => void = () => undefined
  const promise = new Promise<T>((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}
