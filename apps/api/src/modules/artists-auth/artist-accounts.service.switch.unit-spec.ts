import { beforeEach, describe, expect, it } from '@jest/globals'
import { NotFoundException } from '@nestjs/common'
import { prismaMock } from '@test/mocks'
import {
  BROWSER,
  BROWSER_HASH,
  CURRENT,
  IDENTITY_SELECT,
  LIVE_SESSION,
  NOW,
  REFRESH_EXPIRES_AT,
  TARGET,
  useAccountsHarness,
} from './__tests__/fixtures/artist-accounts.service.fixtures'

describe('switching to a saved artist account', () => {
  const harness = useAccountsHarness()
  const { tx } = harness
  const switchTo = (raw: string | undefined = BROWSER, artistId = TARGET) =>
    harness.service().switchAccount(CURRENT, 'current-access', raw, artistId, { userAgent: 'UA' })

  beforeEach(() => {
    tx.artistAccountLink.findFirst.mockResolvedValue({
      session: {
        id: 'target-session',
        refresh_token: 'target-rt',
        artist: { id: TARGET, username: 'target', avatar: null },
      },
    } as never)
    tx.artistSession.findFirst.mockResolvedValue({ id: 'current-session' } as never)
    tx.artistAccountLink.findUnique.mockResolvedValue({ sessionId: 'current-session' } as never)
    tx.artistSession.updateMany.mockResolvedValue({ count: 1 })
  })

  it('looks up a live saved link for the target account in this browser', async () => {
    await switchTo()

    expect(tx.artistAccountLink.findFirst).toHaveBeenCalledWith({
      where: { browserTokenHash: BROWSER_HASH, artistId: TARGET, session: LIVE_SESSION },
      select: {
        session: {
          select: { id: true, refresh_token: true, artist: { select: IDENTITY_SELECT } },
        },
      },
    })
  })

  it('rotates the saved session tokens only while it still holds the refresh token it read', async () => {
    await expect(switchTo()).resolves.toEqual({ access: 'access', refresh: 'refresh' })

    expect(harness.token.generateAccessToken).toHaveBeenCalledWith(
      TARGET,
      'target',
      'artist',
      expect.any(String),
    )
    expect(tx.artistSession.updateMany).toHaveBeenCalledWith({
      where: {
        id: 'target-session',
        artistId: TARGET,
        refresh_token: 'target-rt',
        ...LIVE_SESSION,
      },
      data: {
        access_token: 'hash:access',
        refresh_token: 'hash:refresh',
        expiresAt: REFRESH_EXPIRES_AT,
        lastUsedAt: NOW,
        userAgent: 'UA',
      },
    })
  })

  it('refuses when the browser has no switcher credential', async () => {
    /* called directly: `switchTo(undefined)` would fall back to the default browser token */
    const missing = harness
      .service()
      .switchAccount(CURRENT, 'current-access', undefined, TARGET, { userAgent: 'UA' })

    await expect(missing).rejects.toBeInstanceOf(NotFoundException)
    expect(prismaMock.$transaction).not.toHaveBeenCalled()
  })

  it('does nothing when switching to the account already signed in', async () => {
    await expect(switchTo(BROWSER, CURRENT)).resolves.toBeNull()
    expect(prismaMock.$transaction).not.toHaveBeenCalled()
  })

  it('refuses an account that is not saved in this browser', async () => {
    tx.artistAccountLink.findFirst.mockResolvedValue(null)

    await expect(switchTo()).rejects.toBeInstanceOf(NotFoundException)
    expect(tx.artistSession.updateMany).not.toHaveBeenCalled()
  })

  it('refuses when the saved session changed before it could be rotated', async () => {
    tx.artistSession.updateMany.mockResolvedValue({ count: 0 })

    await expect(switchTo()).rejects.toBeInstanceOf(NotFoundException)
  })
})
