import { clientFetchClient } from '@shared/api/fetchClient'
import { waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { renderAccountHook } from './account.fixture'
import { respondAccounts } from './accounts.fixture'
import { useTwoFactorSetup, useTwoFactorToggle } from './security'

const artistId = 'artist-1'
const artistKey = ['releases', artistId] as const
const otherKey = ['releases', 'artist-2'] as const
const setup = {
  qrCodeDataUrl: 'data:image/png;base64,iVBORw0KGgo',
  manualCode: 'JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP',
}

afterEach(() => {
  vi.restoreAllMocks()
})

function failPost() {
  return vi
    .spyOn(clientFetchClient, 'POST')
    .mockRejectedValue(new TypeError('Failed to fetch'))
}

async function startSetup() {
  const rendered = renderAccountHook(() => useTwoFactorSetup())
  rendered.result.current.mutate()
  await waitFor(() => expect(rendered.result.current.isPending).toBe(false))
  return rendered.result
}

describe('useTwoFactorSetup', () => {
  it('returns the QR code and manual code of a new secret', async () => {
    respondAccounts('POST', 200, setup)
    const result = await startSetup()

    expect(result.current.data).toEqual(setup)
    expect(clientFetchClient.POST).toHaveBeenCalledWith(
      '/api/v1/artists/auth/2fa/setup',
      { signal: expect.any(AbortSignal) },
    )
  })

  it('fails once without retrying when the API refuses', async () => {
    respondAccounts('POST', 500, setup)
    const result = await startSetup()

    expect(result.current.error?.message).toBe('account.error.twoFactorStart')
    expect(clientFetchClient.POST).toHaveBeenCalledOnce()
  })

  it.each([
    ['a non-image QR code', { ...setup, qrCodeDataUrl: 'https://x.test/qr' }],
    ['a short manual code', { ...setup, manualCode: 'JBSWY3DPEHPK3PX' }],
    ['no body', undefined],
  ])('fails when the API answers with %s', async (_, body) => {
    respondAccounts('POST', 200, body)
    const result = await startSetup()

    expect(result.current.error?.message).toBe('account.error.twoFactorStart')
  })

  it('fails with the start message when the network is down', async () => {
    failPost()
    const result = await startSetup()

    expect(result.current.error?.message).toBe('account.error.twoFactorStart')
  })
})

async function toggle(enable: boolean, code = '123456') {
  const rendered = renderAccountHook(() => useTwoFactorToggle(artistId, enable))
  rendered.queryClient.setQueryData(artistKey, { id: artistId })
  rendered.queryClient.setQueryData(otherKey, { id: 'artist-2' })
  rendered.result.current.mutate(code)
  await waitFor(() => expect(rendered.result.current.isPending).toBe(false))
  return rendered
}

const invalidated = (
  rendered: Awaited<ReturnType<typeof toggle>>,
  key: readonly string[],
) => rendered.queryClient.getQueryState(key)?.isInvalidated

describe('useTwoFactorToggle', () => {
  it('enables with the code and refreshes only this artist', async () => {
    respondAccounts('POST', 204, undefined)
    const deleted = respondAccounts('DELETE', 204, undefined)
    const rendered = await toggle(true, '654321')

    expect(rendered.result.current.isSuccess).toBe(true)
    expect(clientFetchClient.POST).toHaveBeenCalledWith(
      '/api/v1/artists/auth/2fa/enable',
      { body: { code: '654321' }, signal: expect.any(AbortSignal) },
    )
    expect(deleted).not.toHaveBeenCalled()
    expect(invalidated(rendered, artistKey)).toBe(true)
    expect(invalidated(rendered, otherKey)).toBe(false)
  })

  it('disables with the code', async () => {
    const posted = respondAccounts('POST', 204, undefined)
    respondAccounts('DELETE', 204, undefined)
    const rendered = await toggle(false, '111222')

    expect(rendered.result.current.isSuccess).toBe(true)
    expect(clientFetchClient.DELETE).toHaveBeenCalledWith(
      '/api/v1/artists/auth/2fa/disable',
      { body: { code: '111222' }, signal: expect.any(AbortSignal) },
    )
    expect(posted).not.toHaveBeenCalled()
    expect(invalidated(rendered, artistKey)).toBe(true)
  })

  it.each([400, 401])(
    'reports a wrong code when the API answers %i',
    async (status) => {
      respondAccounts('POST', status, undefined)
      const rendered = await toggle(true)

      expect(rendered.result.current.error?.message).toBe(
        'account.error.twoFactorCode',
      )
      expect(clientFetchClient.POST).toHaveBeenCalledOnce()
      expect(invalidated(rendered, artistKey)).toBe(false)
    },
  )

  it.each([403, 500])(
    'reports a failure when the API answers %i',
    async (s) => {
      respondAccounts('DELETE', s, undefined)
      const rendered = await toggle(false)

      expect(rendered.result.current.error?.message).toBe(
        'account.error.twoFactorFailed',
      )
      expect(clientFetchClient.DELETE).toHaveBeenCalledOnce()
    },
  )

  it('reports an unconfirmed change when the network is down', async () => {
    failPost()
    const rendered = await toggle(true)

    expect(rendered.result.current.error?.message).toBe(
      'account.error.twoFactorUnconfirmed',
    )
    expect(clientFetchClient.POST).toHaveBeenCalledOnce()
  })
})
