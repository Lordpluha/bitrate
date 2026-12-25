import { describe, expect, it, vi } from 'vitest'

const start = vi.hoisted(() => ({
  handlerFetch: vi.fn(),
}))

vi.mock('./instrument.server', () => ({}))

vi.mock('@sentry/tanstackstart-react', () => ({
  wrapFetchWithSentry: <T>(entry: T): T => entry,
}))

vi.mock('@tanstack/react-start/server-entry', () => ({
  default: { fetch: start.handlerFetch },
  createServerEntry: <T>(entry: T): T => entry,
}))

describe('server entry', () => {
  it('passes each request and its context through to Start and returns its response', async () => {
    const { default: entry } = await import('./server')
    const request = new Request('https://artists.example/releases')
    const opts: Parameters<typeof entry.fetch>[1] = {}
    const response = new Response('ok')
    start.handlerFetch.mockResolvedValue(response)

    const result = await entry.fetch(request, opts)

    const [forwardedRequest, forwardedOpts] =
      start.handlerFetch.mock.lastCall ?? []
    expect(forwardedRequest).toBe(request)
    expect(forwardedOpts).toBe(opts)
    expect(result).toBe(response)
  })
})
