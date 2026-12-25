import type { QueryClient } from '@tanstack/react-query'
import { MutationObserver } from '@tanstack/react-query'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createQueryClient } from './createQueryClient'
import { shouldRetry } from './shouldRetry'

const toasts = vi.hoisted(() => ({
  success: vi.fn<(message: string) => void>(),
  error: vi.fn<(message: string) => void>(),
}))

vi.mock('@bitrate/ui-react', () => ({ toast: toasts }))

let client: QueryClient

beforeEach(() => {
  client = createQueryClient()
})

afterEach(() => {
  client.clear()
  toasts.success.mockReset()
  toasts.error.mockReset()
})

/** Runs one mutation through the client's cache and settles it. */
const mutate = async (meta: Record<string, unknown> | undefined, outcome: 'resolve' | 'reject') => {
  const mutationFn = vi.fn(async () => {
    if (outcome === 'reject') throw new Error('Server said no')
    return 'done'
  })
  const observer = new MutationObserver(client, { mutationFn, meta })
  await observer.mutate().catch(() => undefined)
  return mutationFn
}

describe('createQueryClient defaults', () => {
  it('retries queries by the shared policy, without focus refetch, fresh for 30s', () => {
    const options = client.defaultQueryOptions({ queryKey: ['tracks'] })
    expect(options.retry).toBe(shouldRetry)
    expect(options.refetchOnWindowFocus).toBe(false)
    expect(options.staleTime).toBe(30_000)
  })

  it('never retries a mutation', async () => {
    expect(client.getDefaultOptions().mutations?.retry).toBe(false)
    const mutationFn = await mutate(undefined, 'reject')
    expect(mutationFn).toHaveBeenCalledOnce()
  })
})

describe('createQueryClient mutation feedback', () => {
  it('shows the declared success message', async () => {
    await mutate({ successMessage: 'Playlist saved' }, 'resolve')
    expect(toasts.success).toHaveBeenCalledWith('Playlist saved')
  })

  it('shows no success toast when none is declared', async () => {
    await mutate(undefined, 'resolve')
    await mutate({ errorMessage: 'Not used' }, 'resolve')
    expect(toasts.success).not.toHaveBeenCalled()
  })

  it('ignores feedback meta of the wrong shape', async () => {
    await mutate({ successMessage: 42 }, 'resolve')
    expect(toasts.success).not.toHaveBeenCalled()
  })

  it("shows the error's own message by default", async () => {
    await mutate(undefined, 'reject')
    expect(toasts.error).toHaveBeenCalledWith('Server said no')
  })

  it('replaces the error message with the declared one', async () => {
    await mutate({ errorMessage: 'Could not save the playlist' }, 'reject')
    expect(toasts.error).toHaveBeenCalledWith('Could not save the playlist')
  })

  it('stays quiet on a silent failure', async () => {
    await mutate({ silent: true, errorMessage: 'Shown in the form' }, 'reject')
    expect(toasts.error).not.toHaveBeenCalled()
  })

  it('still toasts when silent is explicitly false', async () => {
    await mutate({ silent: false }, 'reject')
    expect(toasts.error).toHaveBeenCalledOnce()
  })
})
