import { describe, expect, it } from 'vitest'
import { createSupportClient } from './create-support-client.js'

const conversation = { id: 'c1', state: 'bot', messages: [] }

function fakeFetch(respond: () => Response) {
  const calls: RequestInit[] = []
  const fetch = (_input: RequestInfo | URL, init: RequestInit = {}) => {
    calls.push(init)
    return Promise.resolve(respond())
  }
  return { fetch: fetch as typeof globalThis.fetch, calls }
}

function clientAnswering(respond: () => Response) {
  const { fetch, calls } = fakeFetch(respond)
  return { client: createSupportClient({ baseUrl: 'https://api.test', fetch }), calls }
}

describe('createSupportClient requests', () => {
  it('sends JSON without a token header when there is no token', async () => {
    const { client, calls } = clientAnswering(() => Response.json(conversation))

    await client.load('c1')

    const headers = new Headers(calls[0]?.headers)
    expect(headers.get('Content-Type')).toBe('application/json')
    expect(headers.has('x-support-token')).toBe(false)
    expect(calls[0]?.method).toBe('GET')
  })

  it('starts a conversation without a locale and returns no token for a signed-in user', async () => {
    const { client, calls } = clientAnswering(() => Response.json({ conversation }))

    const started = await client.start('listener')

    expect(calls[0]?.body).toBe('{"audience":"listener"}')
    expect(started).toStrictEqual({ conversation })
  })

  it('drops a token that is not a string', async () => {
    const { client } = clientAnswering(() => Response.json({ conversation, token: 42 }))

    expect(await client.start('listener')).toStrictEqual({ conversation })
  })

  it.each([
    ['null', null],
    ['a string', 'ok'],
    ['an object without a conversation', { token: 'secret' }],
  ])('rejects a start response that is %s', async (_label, body) => {
    const { client } = clientAnswering(() => Response.json(body))

    await expect(client.start('listener')).rejects.toThrow(
      'Unexpected support conversation response',
    )
  })

  it('posts the message text and passes the abort signal on', async () => {
    const { client, calls } = clientAnswering(() => new Response(''))
    const { signal } = new AbortController()

    await client.send('c1', 'Hello', undefined, signal).next()

    expect(calls[0]?.method).toBe('POST')
    expect(calls[0]?.body).toBe('{"text":"Hello"}')
    expect(calls[0]?.signal).toBe(signal)
  })

  it('yields nothing when the reply has no body', async () => {
    const { client } = clientAnswering(() => new Response(null, { status: 200 }))

    const events: unknown[] = []
    for await (const event of client.send('c1', 'Hello')) events.push(event)

    expect(events).toEqual([])
  })
})
