import type { FormEvent } from 'react'

export type FetchResult = { data?: unknown; response: Response }

export type Deferred<T> = {
  promise: Promise<T>
  resolve: (value: T) => void
}

export const deferred = <T>(): Deferred<T> => {
  let resolve: (value: T) => void = () => undefined
  const promise = new Promise<T>((res) => {
    resolve = res
  })
  return { promise, resolve }
}

export const okResult = (data?: unknown): FetchResult => ({
  data,
  response: new Response(null, { status: 200 }),
})

export const failedResult = (status = 500): FetchResult => ({
  response: new Response(null, { status }),
})

export const formEvent = (preventDefault: () => void) =>
  ({ preventDefault }) as unknown as FormEvent<HTMLFormElement>
