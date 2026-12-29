import { describe, expect, it, jest } from '@jest/globals'
import type { CallHandler, ExecutionContext } from '@nestjs/common'
import { lastValueFrom, of } from 'rxjs'
import type { PrismaService } from '../prisma/prisma.service'
import { AuditInterceptor } from './audit.interceptor'

type AuditRow = { data: Record<string, unknown> & { metadata: Record<string, unknown> } }

class TrackLikesController {
  like() {
    return undefined
  }
}

class GameControllerBindingsController {
  bind() {
    return undefined
  }
}

class Mp3FilesController {
  upload() {
    return undefined
  }
}

const UUID = '018f47a2-7b5d-7cc3-8d25-8aa38e5f4ea1'
const next: CallHandler = { handle: () => of({ ok: true }) }

const record = async (
  request: object,
  getClass: () => unknown = () => TrackLikesController,
  getHandler: () => unknown = () => TrackLikesController.prototype.like,
) => {
  const create = jest.fn<(args: AuditRow) => Promise<unknown>>().mockResolvedValue({})
  const interceptor = new AuditInterceptor({ auditLog: { create } } as unknown as PrismaService)
  const context = {
    switchToHttp: () => ({ getRequest: () => request }),
    getClass,
    getHandler,
  } as unknown as ExecutionContext
  await lastValueFrom(interceptor.intercept(context, next))
  return create.mock.calls[0]?.[0].data
}

const post = (extra: object = {}) => ({
  method: 'POST',
  route: { path: '/x' },
  params: {},
  ip: '203.0.113.20',
  ...extra,
})

describe('AuditInterceptor entity and actor resolution', () => {
  it('kebab-cases the controller name without its trailing suffix', async () => {
    expect((await record(post()))?.entityType).toBe('track-likes')
    expect(
      (
        await record(
          post(),
          () => GameControllerBindingsController,
          () => GameControllerBindingsController.prototype.bind,
        )
      )?.entityType,
    ).toBe('game-controller-bindings')
    expect(
      (
        await record(
          post(),
          () => Mp3FilesController,
          () => Mp3FilesController.prototype.upload,
        )
      )?.entityType,
    ).toBe('mp3-files')
  })

  it('falls back when the class or handler is unknown', async () => {
    const data = await record(
      post(),
      () => undefined,
      () => undefined,
    )

    expect(data?.entityType).toBe('application')
    expect(data?.action).toBe('application.unknown')
  })

  it('links staff actors through the Staff relation', async () => {
    const data = await record(post({ staff: { id: UUID } }))

    expect(data?.staffId).toBe(UUID)
    expect(data?.userId).toBeUndefined()
    expect(data?.metadata).toEqual(expect.objectContaining({ actorType: 'staff', actorId: UUID }))
  })

  it('records anonymous actors without any actor ID', async () => {
    const data = await record(post())

    expect(data?.staffId).toBeUndefined()
    expect(data?.metadata.actorType).toBe('anonymous')
    expect(data?.metadata).not.toHaveProperty('actorId')
  })

  it('takes the entity ID only from a well-formed UUID string param', async () => {
    const params = { slug: 'not-a-uuid', ids: [UUID], prefixed: `x${UUID}`, suffixed: `${UUID}x` }

    expect((await record(post({ params })))?.entityId).toBeUndefined()
    expect((await record(post({ params: { ...params, id: UUID } })))?.entityId).toBe(UUID)
  })
})
