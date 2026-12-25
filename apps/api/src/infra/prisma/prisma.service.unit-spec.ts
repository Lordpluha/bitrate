import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals'

const mockPoolCtor = jest.fn<(options: unknown) => void>()
const mockPoolEnd = jest.fn<() => Promise<void>>()
const mockAdapterCtor = jest.fn<(pool: unknown) => void>()
const mockClientCtor = jest.fn<(options: unknown) => void>()
const mockConnect = jest.fn<() => Promise<void>>()
const mockDisconnect = jest.fn<() => Promise<void>>()
const mockQueryRaw = jest.fn<(...args: unknown[]) => Promise<unknown>>()
const mockExecuteRaw = jest.fn<(...args: unknown[]) => Promise<number>>()

jest.mock('pg', () => ({
  Pool: class {
    end = mockPoolEnd
    constructor(options: unknown) {
      mockPoolCtor(options)
    }
  },
}))

jest.mock('@prisma/adapter-pg', () => ({
  PrismaPg: class {
    constructor(pool: unknown) {
      mockAdapterCtor(pool)
    }
  },
}))

jest.mock('@prisma/client', () => ({
  PrismaClient: class {
    $connect = mockConnect
    $disconnect = mockDisconnect
    $queryRaw = mockQueryRaw
    $executeRaw = mockExecuteRaw
    constructor(options: unknown) {
      mockClientCtor(options)
    }
  },
}))

import { PrismaPg } from '@prisma/adapter-pg'
import { Pool } from 'pg'
import { PRISMA_GLOBAL_OMIT, PrismaService } from './prisma.service'

type ClientOptions = { adapter: unknown; omit: unknown }

const DATABASE_URL = 'postgresql://user@db:5432/bitrate'
const originalUrl = process.env.DATABASE_URL

describe('PrismaService', () => {
  beforeEach(() => {
    process.env.DATABASE_URL = DATABASE_URL
    mockPoolEnd.mockResolvedValue(undefined)
    mockConnect.mockResolvedValue(undefined)
    mockDisconnect.mockResolvedValue(undefined)
  })

  afterEach(() => {
    jest.clearAllMocks()
    if (originalUrl === undefined) delete process.env.DATABASE_URL
    else process.env.DATABASE_URL = originalUrl
  })

  it('opens a pg pool on DATABASE_URL and hands it to the client through the adapter', () => {
    new PrismaService()

    expect(mockPoolCtor).toHaveBeenCalledWith({ connectionString: DATABASE_URL })
    const pool = mockAdapterCtor.mock.calls[0]?.[0]
    expect(pool).toBeInstanceOf(Pool)
    const options = mockClientCtor.mock.calls[0]?.[0] as ClientOptions
    expect(options.adapter).toBeInstanceOf(PrismaPg)
    expect(options.omit).toBe(PRISMA_GLOBAL_OMIT)
  })

  it('hides the master storage key from every query by default', () => {
    expect(PRISMA_GLOBAL_OMIT).toEqual({ track: { audioUrl: true } })
  })

  it('connects on module init', async () => {
    await new PrismaService().onModuleInit()

    expect(mockConnect).toHaveBeenCalledTimes(1)
  })

  it('disconnects the client and then closes the pool on module destroy', async () => {
    await new PrismaService().onModuleDestroy()

    expect(mockDisconnect).toHaveBeenCalledTimes(1)
    expect(mockPoolEnd).toHaveBeenCalledTimes(1)
    const disconnectOrder = mockDisconnect.mock.invocationCallOrder[0] ?? 0
    const endOrder = mockPoolEnd.mock.invocationCallOrder[0] ?? 0
    expect(disconnectOrder).toBeLessThan(endOrder)
  })

  it('runs a raw query and returns its rows', async () => {
    const rows = [{ id: 1 }]
    mockQueryRaw.mockResolvedValue(rows)
    const sql = { sql: 'SELECT 1', values: [] }

    await expect(new PrismaService().queryRaw(sql as never)).resolves.toBe(rows)
    expect(mockQueryRaw).toHaveBeenCalledWith(sql)
  })

  it('runs a raw statement and returns the affected row count', async () => {
    mockExecuteRaw.mockResolvedValue(3)
    const sql = { sql: 'DELETE FROM x', values: [] }

    await expect(new PrismaService().executeRaw(sql as never)).resolves.toBe(3)
    expect(mockExecuteRaw).toHaveBeenCalledWith(sql)
  })

  it('pings PostgreSQL with a query and reports success', async () => {
    mockQueryRaw.mockResolvedValue([{ '?column?': 1 }])

    await expect(new PrismaService().ping()).resolves.toBe(true)
    expect(mockQueryRaw).toHaveBeenCalledTimes(1)
  })

  it('fails the ping when PostgreSQL rejects the query', async () => {
    mockQueryRaw.mockRejectedValue(new Error('connection refused'))

    await expect(new PrismaService().ping()).rejects.toThrow('connection refused')
  })
})
