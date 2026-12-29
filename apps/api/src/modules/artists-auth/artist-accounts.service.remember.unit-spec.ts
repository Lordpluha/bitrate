import { describe, expect, it } from '@jest/globals'
import { ConflictException, UnauthorizedException } from '@nestjs/common'
import {
  BROWSER,
  BROWSER_HASH,
  CURRENT,
  LIVE_SESSION,
  useAccountsHarness,
} from './__tests__/fixtures/artist-accounts.service.fixtures'
import { SAVED_ACCOUNT_LIMIT } from './artist-accounts.service'

const LINK_KEY = {
  browserTokenHash_artistId: { browserTokenHash: BROWSER_HASH, artistId: CURRENT },
}

describe('remembering the current artist account', () => {
  const harness = useAccountsHarness()
  const { tx } = harness
  const remember = () => harness.service().remember(CURRENT, 'current-access', BROWSER)

  it('saves the live session behind the presented access token', async () => {
    tx.artistSession.findFirst.mockResolvedValue({ id: 'current-session' } as never)
    tx.artistAccountLink.findUnique.mockResolvedValue(null)
    tx.artistAccountLink.count.mockResolvedValue(SAVED_ACCOUNT_LIMIT - 1)

    await expect(remember()).resolves.toBe(BROWSER)

    expect(tx.artistSession.findFirst).toHaveBeenCalledWith({
      where: { artistId: CURRENT, access_token: 'hash:current-access', ...LIVE_SESSION },
      select: { id: true },
    })
    expect(tx.artistAccountLink.findUnique).toHaveBeenCalledWith({
      where: LINK_KEY,
      select: { sessionId: true },
    })
    expect(tx.artistAccountLink.count).toHaveBeenCalledWith({
      where: { browserTokenHash: BROWSER_HASH },
    })
    expect(tx.artistAccountLink.upsert).toHaveBeenCalledWith({
      where: LINK_KEY,
      create: { browserTokenHash: BROWSER_HASH, artistId: CURRENT, sessionId: 'current-session' },
      update: { sessionId: 'current-session' },
    })
  })

  it('refreshes an already saved account even when the browser is full', async () => {
    tx.artistSession.findFirst.mockResolvedValue({ id: 'current-session' } as never)
    tx.artistAccountLink.findUnique.mockResolvedValue({ sessionId: 'old-session' } as never)
    tx.artistAccountLink.count.mockResolvedValue(SAVED_ACCOUNT_LIMIT)

    await expect(remember()).resolves.toBe(BROWSER)

    expect(tx.artistAccountLink.upsert).toHaveBeenCalledTimes(1)
  })

  it('refuses a new account once the browser holds the limit', async () => {
    tx.artistSession.findFirst.mockResolvedValue({ id: 'current-session' } as never)
    tx.artistAccountLink.findUnique.mockResolvedValue(null)
    tx.artistAccountLink.count.mockResolvedValue(SAVED_ACCOUNT_LIMIT)

    await expect(remember()).rejects.toBeInstanceOf(ConflictException)
    expect(tx.artistAccountLink.upsert).not.toHaveBeenCalled()
  })

  it('refuses when the access token no longer matches a live session', async () => {
    tx.artistSession.findFirst.mockResolvedValue(null)

    await expect(remember()).rejects.toBeInstanceOf(UnauthorizedException)
    expect(tx.artistAccountLink.upsert).not.toHaveBeenCalled()
  })

  it('issues a fresh switcher credential when the browser has none', async () => {
    tx.artistSession.findFirst.mockResolvedValue({ id: 'current-session' } as never)
    tx.artistAccountLink.findUnique.mockResolvedValue(null)
    tx.artistAccountLink.count.mockResolvedValue(0)

    const credential = await harness.service().remember(CURRENT, 'current-access', undefined)

    expect(credential).toMatch(/^[a-f0-9]{64}$/)
    expect(tx.artistAccountLink.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        create: expect.objectContaining({ browserTokenHash: `hash:${credential}` }),
      }),
    )
  })
})
