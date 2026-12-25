import { afterEach, beforeEach, jest } from '@jest/globals'
import type { TokenService } from '@modules/tokens/token.service'
import type { Prisma } from '@prisma/client'
import { prismaMock, resetPrismaMock } from '@test/mocks'
import { type DeepMockProxy, mockDeep, mockReset } from 'jest-mock-extended'
import { ArtistAccountsService } from '../../artist-accounts.service'

export const BROWSER = 'b'.repeat(64)
export const BROWSER_HASH = `hash:${BROWSER}`
export const CURRENT = '019a0000-0000-7000-8000-000000000001'
export const TARGET = '019a0000-0000-7000-8000-000000000002'
export const NOW = new Date('2026-12-05T10:00:00.000Z')
export const REFRESH_EXPIRES_AT = new Date('2026-12-31T00:00:00.000Z')
export const IDENTITY_SELECT = { id: true, username: true, avatar: true }
/** The filter every query uses to keep only sessions that still sign someone in. */
export const LIVE_SESSION = { expiresAt: { gt: NOW }, artist: { deletedAt: null } }

/** What one spec needs to drive the saved-accounts service. */
export type AccountsHarness = {
  tx: DeepMockProxy<Prisma.TransactionClient>
  token: DeepMockProxy<TokenService>
  service: () => ArtistAccountsService
}

/** Registers hooks that rebuild the service over fresh Prisma and token mocks per test. */
export function useAccountsHarness(): AccountsHarness {
  const tx = mockDeep<Prisma.TransactionClient>()
  const token = mockDeep<TokenService>()
  let service: ArtistAccountsService | undefined

  beforeEach(() => {
    jest.useFakeTimers({ now: NOW })
    resetPrismaMock()
    mockReset(tx)
    mockReset(token)
    prismaMock.$transaction.mockImplementation(async (callback) => {
      if (typeof callback !== 'function') throw new Error('Expected transaction')
      return await callback(tx)
    })
    token.hashToken.mockImplementation((raw) => `hash:${raw}`)
    token.generateAccessToken.mockResolvedValue('access')
    token.generateRefreshToken.mockResolvedValue('refresh')
    token.getRefreshTokenExpiresAt.mockReturnValue(REFRESH_EXPIRES_AT)
    service = new ArtistAccountsService(prismaMock, token)
  })

  afterEach(() => {
    jest.useRealTimers()
  })

  return {
    tx,
    token,
    service: () => {
      if (!service) throw new Error('Harness used outside a test')
      return service
    },
  }
}
