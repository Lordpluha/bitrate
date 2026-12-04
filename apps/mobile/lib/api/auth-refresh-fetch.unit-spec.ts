import { createAuthRefreshFetch } from './auth-refresh-fetch'

const respond = (status: number) => new Response(null, { status })
const ME = 'https://api.test/api/v1/auth/me'

function setup({ statuses, refreshed = true }: { statuses: number[]; refreshed?: boolean }) {
  const send = jest.fn()
  for (const status of statuses) send.mockResolvedValueOnce(respond(status))
  const refresh = jest.fn().mockResolvedValue(refreshed)
  const onExpired = jest.fn()
  return { send, refresh, onExpired, run: createAuthRefreshFetch({ send, refresh, onExpired }) }
}

describe('createAuthRefreshFetch', () => {
  it('passes a successful response through', async () => {
    const { run, refresh } = setup({ statuses: [200] })
    expect((await run(new Request(ME))).status).toBe(200)
    expect(refresh).not.toHaveBeenCalled()
  })

  it('refreshes the session on a 401 and replays the request', async () => {
    const { run, send } = setup({ statuses: [401, 200] })
    expect((await run(new Request(ME))).status).toBe(200)
    expect(send).toHaveBeenCalledTimes(2)
  })

  it('reports an expired session when the refresh fails', async () => {
    const { run, onExpired } = setup({ statuses: [401], refreshed: false })
    expect((await run(new Request(ME))).status).toBe(401)
    expect(onExpired).toHaveBeenCalledTimes(1)
  })

  it('never refreshes for the auth endpoints themselves', async () => {
    const { run, refresh } = setup({ statuses: [401] })
    expect((await run(new Request('https://api.test/api/v1/auth/login'))).status).toBe(401)
    expect(refresh).not.toHaveBeenCalled()
  })
})
