import { describe, expect, it } from '@jest/globals'
import { ConflictException, NotFoundException } from '@nestjs/common'
import { prismaMock } from '@test/mocks'
import {
  BROWSER,
  BROWSER_HASH,
  CURRENT,
  NOW,
  TARGET,
  useAccountsHarness,
} from './__tests__/fixtures/artist-accounts.service.fixtures'

describe('removing saved artist accounts', () => {
  const harness = useAccountsHarness()
  const { tx } = harness

  describe('one account', () => {
    it('signs out the saved session of that account in this browser', async () => {
      tx.artistAccountLink.findUnique.mockResolvedValue({ sessionId: 'target-session' } as never)

      await harness.service().remove(CURRENT, BROWSER, TARGET)

      expect(tx.artistAccountLink.findUnique).toHaveBeenCalledWith({
        where: { browserTokenHash_artistId: { browserTokenHash: BROWSER_HASH, artistId: TARGET } },
        select: { sessionId: true },
      })
      expect(tx.artistSession.deleteMany).toHaveBeenCalledWith({
        where: { id: 'target-session', artistId: TARGET },
      })
    })

    it('refuses to remove the account that is signed in', async () => {
      await expect(harness.service().remove(CURRENT, BROWSER, CURRENT)).rejects.toBeInstanceOf(
        ConflictException,
      )
      expect(prismaMock.$transaction).not.toHaveBeenCalled()
    })

    it('refuses when the browser has no switcher credential', async () => {
      await expect(harness.service().remove(CURRENT, undefined, TARGET)).rejects.toBeInstanceOf(
        NotFoundException,
      )
      expect(prismaMock.$transaction).not.toHaveBeenCalled()
    })

    it('refuses an account that is not saved in this browser', async () => {
      tx.artistAccountLink.findUnique.mockResolvedValue(null)

      await expect(harness.service().remove(CURRENT, BROWSER, TARGET)).rejects.toBeInstanceOf(
        NotFoundException,
      )
      expect(tx.artistSession.deleteMany).not.toHaveBeenCalled()
    })
  })

  describe('the whole browser', () => {
    it('reads which session belongs to which saved artist', async () => {
      tx.artistAccountLink.findMany.mockResolvedValue([] as never)

      await harness.service().forgetBrowser(BROWSER)

      expect(tx.artistAccountLink.findMany).toHaveBeenCalledWith({
        where: { browserTokenHash: BROWSER_HASH },
        select: { sessionId: true, artistId: true },
      })
    })

    it('deletes no sessions when nothing is saved', async () => {
      tx.artistAccountLink.findMany.mockResolvedValue([] as never)

      await harness.service().forgetBrowser(BROWSER)

      expect(tx.artistSession.deleteMany).not.toHaveBeenCalled()
    })
  })

  it('locks the browser and prunes its expired or deleted links before changing them', async () => {
    tx.artistAccountLink.findMany.mockResolvedValue([] as never)

    await harness.service().forgetBrowser(BROWSER)

    expect(tx.$executeRaw).toHaveBeenCalledTimes(1)
    expect(tx.$executeRaw.mock.calls[0]?.[0]).toMatchObject({ values: [BROWSER_HASH] })
    expect(tx.artistAccountLink.deleteMany).toHaveBeenCalledWith({
      where: {
        browserTokenHash: BROWSER_HASH,
        OR: [
          { session: { expiresAt: { lte: NOW } } },
          { session: { artist: { deletedAt: { not: null } } } },
        ],
      },
    })
  })
})
