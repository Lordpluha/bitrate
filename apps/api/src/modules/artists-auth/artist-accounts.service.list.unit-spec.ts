import { describe, expect, it } from '@jest/globals'
import { UnauthorizedException } from '@nestjs/common'
import { prismaMock } from '@test/mocks'
import {
  BROWSER,
  BROWSER_HASH,
  CURRENT,
  IDENTITY_SELECT,
  LIVE_SESSION,
  TARGET,
  useAccountsHarness,
} from './__tests__/fixtures/artist-accounts.service.fixtures'
import { SAVED_ACCOUNT_LIMIT } from './artist-accounts.service'

const current = { id: CURRENT, username: 'current', avatar: null }
const other = { id: TARGET, username: 'other', avatar: 'a.png' }
const savedLink = (artist: { id: string; username: string; avatar: string | null }) => ({
  session: { artist },
})

describe('listing saved artist accounts', () => {
  const harness = useAccountsHarness()

  it('reads the signed-in artist identity and the live links saved in this browser', async () => {
    prismaMock.artist.findFirst.mockResolvedValue(current as never)
    prismaMock.artistAccountLink.findMany.mockResolvedValue([] as never)

    await harness.service().list(CURRENT, BROWSER)

    expect(prismaMock.artist.findFirst).toHaveBeenCalledWith({
      where: { id: CURRENT, deletedAt: null },
      select: IDENTITY_SELECT,
    })
    expect(prismaMock.artistAccountLink.findMany).toHaveBeenCalledWith({
      where: { browserTokenHash: BROWSER_HASH, session: LIVE_SESSION },
      orderBy: { addedAt: 'asc' },
      take: SAVED_ACCOUNT_LIMIT,
      select: { session: { select: { artist: { select: IDENTITY_SELECT } } } },
    })
  })

  it('puts the current account first, marks it, and drops its saved duplicate', async () => {
    prismaMock.artist.findFirst.mockResolvedValue(current as never)
    prismaMock.artistAccountLink.findMany.mockResolvedValue([
      savedLink(current),
      savedLink(other),
    ] as never)

    await expect(harness.service().list(CURRENT, BROWSER)).resolves.toEqual({
      accounts: [
        { ...current, current: true },
        { ...other, current: false },
      ],
      limit: SAVED_ACCOUNT_LIMIT,
    })
  })

  it('lists only the current account when the browser has no switcher credential', async () => {
    prismaMock.artist.findFirst.mockResolvedValue(current as never)

    await expect(harness.service().list(CURRENT, undefined)).resolves.toEqual({
      accounts: [{ ...current, current: true }],
      limit: SAVED_ACCOUNT_LIMIT,
    })
    expect(prismaMock.artistAccountLink.findMany).not.toHaveBeenCalled()
  })

  it.each([
    ['a prefix', `x${BROWSER}`],
    ['a suffix', `${BROWSER}x`],
  ])('ignores a switcher credential with %s around the hex token', async (_label, raw) => {
    prismaMock.artist.findFirst.mockResolvedValue(current as never)

    await expect(harness.service().list(CURRENT, raw)).resolves.toEqual({
      accounts: [{ ...current, current: true }],
      limit: SAVED_ACCOUNT_LIMIT,
    })
    expect(prismaMock.artistAccountLink.findMany).not.toHaveBeenCalled()
    expect(harness.token.hashToken).not.toHaveBeenCalled()
  })

  it('rejects a signed-in artist who no longer exists', async () => {
    prismaMock.artist.findFirst.mockResolvedValue(null)
    prismaMock.artistAccountLink.findMany.mockResolvedValue([] as never)

    await expect(harness.service().list(CURRENT, BROWSER)).rejects.toBeInstanceOf(
      UnauthorizedException,
    )
  })
})
