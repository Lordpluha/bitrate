import { api } from '@/lib/api/client'

import { logIn } from './log-in'

jest.mock('@/lib/api/client', () => ({ api: { POST: jest.fn() } }))

const credentials = { email: 'maya@bitrate.app', password: 'Str0ng!Passw0rd' }

const answer = (data: unknown) =>
  jest.mocked(api.POST).mockResolvedValue({
    data,
    response: new Response(null, { status: 200 }),
  } as never)

describe('logIn', () => {
  it('asks for the second factor when the API says so, although the token stays in a cookie', async () => {
    answer({ requires2fa: true })

    await expect(logIn(credentials)).resolves.toEqual({ kind: 'two-factor' })
  })

  it('is signed in when the API answers with an empty body', async () => {
    answer(undefined)

    await expect(logIn(credentials)).resolves.toEqual({ kind: 'signed-in' })
  })
})
