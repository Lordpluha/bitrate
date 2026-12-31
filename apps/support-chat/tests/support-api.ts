import { vi } from 'vitest'

/** One conversation as the API returns it. */
export const conversation = (messages: { role: string; text: string }[] = [], state = 'bot') => ({
  id: 'c1',
  state,
  messages: messages.map((message, index) => ({ id: `m${index}`, citations: [], ...message })),
})

const json = (body: unknown) => new Response(JSON.stringify(body))

const stream = (...events: [type: string, data: unknown][]) =>
  new Response(
    events.map(([type, data]) => `event: ${type}\ndata: ${JSON.stringify(data)}\n\n`).join(''),
  )

/** A `fetch` that answers like the support API; `saved` is what a reload finds. */
export function supportApi(saved: unknown = conversation()) {
  return vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const { pathname } = new URL(String(input))
    if (pathname.endsWith('/messages')) {
      return stream(['text-delta', { text: 'Open settings.' }], ['done', { outcome: 'answered' }])
    }
    if (init?.method === 'POST') return json({ conversation: conversation(), token: 'guest-token' })
    return json(saved)
  })
}
