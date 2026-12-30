import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { PrismaService } from '../prisma/prisma.service.js'
import { LeaseService } from './lease.service.js'

type Row = { key: string; owner: string; expiresAt: Date }

/** The two conditional writes of the `Lease` table, over one map. */
function setup() {
  const rows = new Map<string, Row>()
  const lease = {
    createMany: ({ data }: { data: Row }) => {
      if (rows.has(data.key)) return Promise.resolve({ count: 0 })
      rows.set(data.key, data)
      return Promise.resolve({ count: 1 })
    },
    updateMany: (args: {
      where: { key: string; expiresAt: { lte: Date } }
      data: Omit<Row, 'key'>
    }) => {
      const row = rows.get(args.where.key)
      if (!row || row.expiresAt > args.where.expiresAt.lte) return Promise.resolve({ count: 0 })
      rows.set(row.key, { ...row, ...args.data })
      return Promise.resolve({ count: 1 })
    },
    deleteMany: ({ where }: { where: { key: string; owner: string } }) => {
      if (rows.get(where.key)?.owner !== where.owner) return Promise.resolve({ count: 0 })
      rows.delete(where.key)
      return Promise.resolve({ count: 1 })
    },
  }
  return new LeaseService({ lease } as unknown as PrismaService)
}

describe('LeaseService', () => {
  beforeEach(() => {
    vi.useFakeTimers({ now: new Date('2026-12-30T10:00:00Z') })
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('refuses a second holder until the first releases', async () => {
    const leases = setup()
    const release = await leases.acquire('turn:1', 120)
    expect(release).toBeDefined()
    await expect(leases.acquire('turn:1', 120)).resolves.toBeUndefined()
    await expect(leases.acquire('turn:2', 120)).resolves.toBeDefined()

    await release?.()

    await expect(leases.acquire('turn:1', 120)).resolves.toBeDefined()
  })

  it('passes to a new holder once it expires', async () => {
    const leases = setup()
    await leases.acquire('turn:1', 120)
    vi.advanceTimersByTime(119_999)
    await expect(leases.acquire('turn:1', 120)).resolves.toBeUndefined()
    vi.advanceTimersByTime(1)
    await expect(leases.acquire('turn:1', 120)).resolves.toBeDefined()
  })

  it('does not free the lease of the next holder on a late release', async () => {
    const leases = setup()
    const late = await leases.acquire('turn:1', 120)
    vi.advanceTimersByTime(120_000)
    await leases.acquire('turn:1', 120)

    await late?.()

    await expect(leases.acquire('turn:1', 120)).resolves.toBeUndefined()
  })
})
