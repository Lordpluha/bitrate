import { describe, expect, it } from '@jest/globals'
import { Prisma } from '@prisma/client'
import { isPrismaP2002, isPrismaP2025, isPrismaP2034 } from './prisma'

const knownError = (code: string) =>
  new Prisma.PrismaClientKnownRequestError('Prisma failed', { code, clientVersion: 'test' })

describe('Prisma error guards', () => {
  it.each([
    ['P2025', isPrismaP2025],
    ['P2002', isPrismaP2002],
    ['P2034', isPrismaP2034],
  ])('recognises a Prisma %s error', (code, guard) => {
    expect(guard(knownError(code))).toBe(true)
  })

  it.each([
    ['P2025', isPrismaP2025],
    ['P2002', isPrismaP2002],
    ['P2034', isPrismaP2034],
  ])('rejects a Prisma error with a code other than %s', (_code, guard) => {
    expect(guard(knownError('P2003'))).toBe(false)
  })

  it.each([
    ['P2025', isPrismaP2025],
    ['P2002', isPrismaP2002],
    ['P2034', isPrismaP2034],
  ])('rejects a non-Prisma error that carries the %s code', (code, guard) => {
    expect(guard({ code })).toBe(false)
  })
})
