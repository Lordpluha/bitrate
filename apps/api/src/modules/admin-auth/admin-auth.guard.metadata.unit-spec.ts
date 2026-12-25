import { beforeEach, describe, expect, it, jest } from '@jest/globals'
import type { TokenService } from '@modules/tokens/token.service'
import { ForbiddenException, HttpStatus, SetMetadata } from '@nestjs/common'
import { Reflector } from '@nestjs/core'
import { DECORATORS } from '@nestjs/swagger'
import { prismaMock, resetPrismaMock } from '@test/mocks'
import { buildStaff, buildStaffSession } from './__tests__/fixtures/admin-auth.fixtures'
import { RequirePermission } from './access'
import { AdminAuth, AdminAuthGuard, AdminRefreshAuth } from './admin-auth.guard'
import { UNAUTHORIZED_ERRORS } from './errors'

/** A controller whose class sets the access floor and whose methods narrow it. */
@AdminAuth()
class AccessController {
  @RequirePermission('artists:delete')
  remove(): void {
    // Route body is irrelevant: only its metadata is read.
  }

  sessionOnly(): void {
    // Route body is irrelevant: only its metadata is read.
  }
}

/** A controller guarded by the refresh cookie only. */
@AdminRefreshAuth()
class RefreshController {
  refresh(): void {
    // Route body is irrelevant: only its metadata is read.
  }
}

/** A controller carrying a token requirement the guard does not know. */
@SetMetadata('tokenRequirement', 'magic-link')
class UnknownRequirementController {
  open(): void {
    // Route body is irrelevant: only its metadata is read.
  }
}

/** The Swagger 401 schema the `AdminAuth` decorator documents. */
type UnauthorizedResponseDoc = {
  schema: { type: string; properties: Record<string, Record<string, unknown>> }
}

const makeContext = (controller: object, handler: () => void, cookies: Record<string, string>) => ({
  getHandler: () => handler,
  getClass: () => controller,
  switchToHttp: () => ({ getRequest: () => ({ cookies }) }),
})

describe('AdminAuthGuard — route metadata', () => {
  let guard: AdminAuthGuard
  let tokenService: jest.Mocked<TokenService>

  beforeEach(() => {
    resetPrismaMock()
    tokenService = {
      verifyToken: jest.fn(),
      hashToken: jest.fn((token: string) => `hashed:${token}`),
    } as unknown as jest.Mocked<TokenService>
    guard = new AdminAuthGuard(prismaMock, new Reflector(), tokenService)
  })

  const authenticateModerator = () => {
    tokenService.verifyToken.mockResolvedValue({
      sub: 'staff-1',
      username: 'ops',
      type: 'staff',
    } as never)
    prismaMock.staff.findFirst.mockResolvedValue(
      buildStaff({
        role: { name: 'MODERATOR', builtIn: false },
        permissions: ['artists:read'],
      }) as never,
    )
    prismaMock.staffSession.findFirst.mockResolvedValue(buildStaffSession() as never)
  }

  it('reads the access requirement from the controller class', async () => {
    authenticateModerator()
    const ctx = makeContext(AccessController, AccessController.prototype.sessionOnly, {
      staff_access_token: 'at',
    })

    await expect(guard.canActivate(ctx as never)).resolves.toBe(true)
  })

  it('enforces the permission declared on the handler', async () => {
    authenticateModerator()
    const ctx = makeContext(AccessController, AccessController.prototype.remove, {
      staff_access_token: 'at',
    })

    await expect(guard.canActivate(ctx as never)).rejects.toThrow(ForbiddenException)
  })

  it('demands the refresh cookie on a refresh route', async () => {
    const ctx = makeContext(RefreshController, RefreshController.prototype.refresh, {
      staff_access_token: 'at',
    })

    await expect(guard.canActivate(ctx as never)).rejects.toThrow(
      UNAUTHORIZED_ERRORS.REFRESH_TOKEN_REQUIRED,
    )
    expect(tokenService.verifyToken).not.toHaveBeenCalled()
  })

  it('accepts a refresh route that carries the refresh cookie', async () => {
    authenticateModerator()
    const ctx = makeContext(RefreshController, RefreshController.prototype.refresh, {
      staff_refresh_token: 'rt',
    })

    await expect(guard.canActivate(ctx as never)).resolves.toBe(true)
  })

  it('rejects a route with an unknown token requirement', async () => {
    const ctx = makeContext(
      UnknownRequirementController,
      UnknownRequirementController.prototype.open,
      {
        staff_access_token: 'at',
        staff_refresh_token: 'rt',
      },
    )

    await expect(guard.canActivate(ctx as never)).rejects.toThrow(
      UNAUTHORIZED_ERRORS.INVALID_TOKEN_REQUIREMENT,
    )
    expect(tokenService.verifyToken).not.toHaveBeenCalled()
  })
})

/** Reads the 401 schema `AdminAuth` attached to the controller class. */
const unauthorizedSchema = () => {
  const responses = Reflect.getMetadata(DECORATORS.API_RESPONSE, AccessController) as Record<
    string,
    UnauthorizedResponseDoc | undefined
  >
  return responses[HttpStatus.UNAUTHORIZED]?.schema
}

describe('AdminAuth — Swagger 401 response', () => {
  it('documents an object body', () => {
    expect(unauthorizedSchema()?.type).toBe('object')
  })

  it('documents every field of the error body', () => {
    expect(unauthorizedSchema()?.properties).toMatchObject({
      statusCode: { type: 'number', example: HttpStatus.UNAUTHORIZED },
      message: {
        type: 'string',
        enum: Object.values(UNAUTHORIZED_ERRORS),
        example: UNAUTHORIZED_ERRORS.INVALID_OR_EXPIRED_TOKEN,
      },
      error: { type: 'string', example: 'Unauthorized' },
      code: { type: 'string' },
    })
  })
})
