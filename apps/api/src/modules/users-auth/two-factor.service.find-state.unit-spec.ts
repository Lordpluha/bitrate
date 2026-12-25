import type { AppConfig } from '@common/config'
import { beforeEach, describe, expect, it } from '@jest/globals'
import { selectTwoFAFields } from '@modules/auth-core'
import { BadRequestException } from '@nestjs/common'
import type { ConfigService } from '@nestjs/config'
import type { JwtService } from '@nestjs/jwt'
import { prismaMock, resetPrismaMock } from '@test/mocks'
import { mockDeep } from 'jest-mock-extended'
import { buildUser } from '../users/__tests__/fixtures/users.fixtures'
import { TwoFactorService } from './two-factor.service'

describe('TwoFactorService state lookup', () => {
  let service: TwoFactorService

  beforeEach(() => {
    resetPrismaMock()
    service = new TwoFactorService(
      prismaMock,
      mockDeep<JwtService>(),
      mockDeep<ConfigService<AppConfig>>(),
    )
  })

  it("reads only the 2FA fields of the requesting user's own row", async () => {
    const user = buildUser({ id: 'user-42', twoFactorEnabled: true, twoFactorSecret: 'SECRET' })
    prismaMock.user.findUniqueOrThrow.mockResolvedValue(user as never)

    await expect(service.setupTwoFactor('user-42')).rejects.toThrow(BadRequestException)

    expect(prismaMock.user.findUniqueOrThrow).toHaveBeenCalledWith({
      where: { id: 'user-42' },
      select: selectTwoFAFields,
    })
  })
})
