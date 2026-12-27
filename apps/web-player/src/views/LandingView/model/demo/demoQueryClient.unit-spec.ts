import {
  MutationObserver,
  type MutationOptions,
  type QueryClient,
} from '@tanstack/react-query'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  createDemoQueryClient,
  type DemoMutationEffect,
  type DemoResolver,
  type DemoSeed,
} from './demoQueryClient'

type ClientInput = {
  seeds?: readonly DemoSeed[]
  effects?: Readonly<Record<string, DemoMutationEffect>>
  resolve?: DemoResolver
}

const makeClient = ({
  seeds = [],
  effects = {},
  resolve = () => undefined,
}: ClientInput = {}) => createDemoQueryClient({ effects, resolve, seeds })

const failure = async (promise: Promise<unknown>) => {
  try {
    await promise
  } catch (error) {
    return error
  }
  throw new Error('expected the promise to reject')
}

type MutateInput = {
  client: QueryClient
  mutationKey?: readonly unknown[]
  variables: unknown
}

const mutate = ({ client, mutationKey, variables }: MutateInput) =>
  new MutationObserver<unknown, Error, unknown>(client, { mutationKey }).mutate(
    variables,
  )

afterEach(() => {
  vi.unstubAllEnvs()
  vi.restoreAllMocks()
})

describe('createDemoQueryClient seeds', () => {
  it('starts with every seed in the cache under its exact key', () => {
    const client = makeClient({
      seeds: [
        [['auth', 'me'], { id: 'u1' }],
        [['tracks', 'liked', 'all'], []],
      ],
    })
    expect(client.getQueryData(['auth', 'me'])).toEqual({ id: 'u1' })
    expect(client.getQueryData(['tracks', 'liked', 'all'])).toEqual([])
  })
})

describe('demo queries', () => {
  it('answers from the seeded cache, never from the hook queryFn', async () => {
    const hookFetch = vi.fn(async () => 'network')
    const client = makeClient({ seeds: [[['auth', 'me'], 'seeded']] })
    await expect(
      client.fetchQuery({ queryFn: hookFetch, queryKey: ['auth', 'me'] }),
    ).resolves.toBe('seeded')
    expect(hookFetch).not.toHaveBeenCalled()
  })

  it('answers an unseeded key from the resolver', async () => {
    const hookFetch = vi.fn(async () => 'network')
    const resolve = vi.fn((key: readonly unknown[]) =>
      key[0] === 'albums' ? 'resolved' : undefined,
    )
    const client = makeClient({ resolve })
    await expect(
      client.fetchQuery({ queryFn: hookFetch, queryKey: ['albums', 1] }),
    ).resolves.toBe('resolved')
    expect(resolve).toHaveBeenCalledWith(['albums', 1])
    expect(hookFetch).not.toHaveBeenCalled()
  })

  it('rejects a key nobody seeded with a demo offline error naming it', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const client = makeClient()
    const error = await failure(
      client.fetchQuery({ queryFn: async () => 'net', queryKey: ['x', 1] }),
    )
    expect(error).toBeInstanceOf(Error)
    expect(error).toMatchObject({
      message: 'Landing demo: ["x",1] stays local',
      name: 'DemoOfflineError',
    })
    expect(warn).not.toHaveBeenCalled()
  })

  it('warns about the missing seed in development', async () => {
    vi.stubEnv('NODE_ENV', 'development')
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const client = makeClient()
    await failure(client.fetchQuery({ queryKey: ['missing'] }))
    expect(warn).toHaveBeenCalledWith('[landing demo] no seed for', ['missing'])
  })

  it('never refetches, retries or expires a demo query', () => {
    const options = makeClient().defaultQueryOptions({ queryKey: ['any'] })
    expect(options).toMatchObject({
      gcTime: Number.POSITIVE_INFINITY,
      refetchInterval: false,
      refetchOnMount: false,
      refetchOnReconnect: false,
      refetchOnWindowFocus: false,
      retry: false,
      staleTime: Number.POSITIVE_INFINITY,
    })
  })
})

describe('demo mutations', () => {
  it('applies the effect keyed by the string parts of the mutation key', async () => {
    const like = vi.fn<DemoMutationEffect>()
    const client = makeClient({
      effects: { 'post /api/v1/tracks/{id}/like': like },
    })
    const variables = { params: { path: { id: 't1' } } }
    const error = await failure(
      mutate({
        client,
        mutationKey: ['post', '/api/v1/tracks/{id}/like', 7],
        variables,
      }),
    )
    expect(like).toHaveBeenCalledTimes(1)
    expect(like).toHaveBeenCalledWith({ client, variables })
    expect(error).toMatchObject({
      message: 'Landing demo: post /api/v1/tracks/{id}/like stays local',
      name: 'DemoOfflineError',
    })
  })

  it('rejects quietly when no effect matches the key', async () => {
    const client = makeClient({ effects: {} })
    const error = await failure(
      mutate({ client, mutationKey: ['post', '/api/v1/x'], variables: {} }),
    )
    expect(error).toMatchObject({
      message: 'Landing demo: post /api/v1/x stays local',
      name: 'DemoOfflineError',
    })
  })

  it('names an unkeyed mutation generically', async () => {
    const error = await failure(mutate({ client: makeClient(), variables: {} }))
    expect(error).toMatchObject({
      message: 'Landing demo: a mutation stays local',
      name: 'DemoOfflineError',
    })
  })

  it('never retries a demo mutation', () => {
    const options: MutationOptions<unknown, Error, unknown> = {}
    expect(makeClient().defaultMutationOptions(options).retry).toBe(false)
  })
})
