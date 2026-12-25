import { beforeEach, describe, expect, it } from '@jest/globals'
import { ConflictException, UnauthorizedException } from '@nestjs/common'
import { prismaMock, resetPrismaMock } from '@test/mocks'
import { isSelfDeleted, resolvePendingDeletion } from './resolve-pending-deletion'

const DELETED = new Date('2026-12-01T10:00:00.000Z')
const EARLIER = new Date('2026-11-01T10:00:00.000Z')

const resolve = (deletedAt: Date | null, selfDeletedAt: Date | null, restore: boolean) =>
  resolvePendingDeletion({
    prisma: prismaMock,
    account: { id: 'user-1', deletedAt, selfDeletedAt },
    restore,
  })

describe('resolvePendingDeletion', () => {
  beforeEach(() => {
    resetPrismaMock()
    prismaMock.user.updateMany.mockResolvedValue({ count: 1 })
  })

  it('lets an active account through untouched', async () => {
    await resolve(null, null, false)
    expect(prismaMock.user.updateMany).not.toHaveBeenCalled()
  })

  it('offers to cancel a deletion the owner asked for', async () => {
    await expect(resolve(DELETED, DELETED, false)).rejects.toThrow(ConflictException)
    expect(prismaMock.user.updateMany).not.toHaveBeenCalled()
  })

  it('cancels it on request', async () => {
    await resolve(DELETED, DELETED, true)
    expect(prismaMock.user.updateMany).toHaveBeenCalledWith({
      where: { id: 'user-1', deletedAt: DELETED },
      data: { deletedAt: null, selfDeletedAt: null },
    })
  })

  it.each([
    ['a staff take-down', null],
    ['a staff take-down after an earlier, restored self-deletion', EARLIER],
  ])('never undoes %s', async (_label, selfDeletedAt) => {
    await expect(resolve(DELETED, selfDeletedAt, true)).rejects.toThrow(UnauthorizedException)
    expect(prismaMock.user.updateMany).not.toHaveBeenCalled()
  })

  it('refuses to restore an account another request already changed', async () => {
    prismaMock.user.updateMany.mockResolvedValue({ count: 0 })

    await expect(resolve(DELETED, DELETED, true)).rejects.toThrow(UnauthorizedException)
  })
})

describe('isSelfDeleted', () => {
  it('is false for an active account', () => {
    expect(isSelfDeleted({ deletedAt: null, selfDeletedAt: null })).toBe(false)
  })

  it('is true only when both instants match', () => {
    expect(isSelfDeleted({ deletedAt: DELETED, selfDeletedAt: new Date(DELETED) })).toBe(true)
    expect(isSelfDeleted({ deletedAt: DELETED, selfDeletedAt: EARLIER })).toBe(false)
  })
})
