import { randomUUID } from 'node:crypto'
import { Injectable } from '@nestjs/common'
import { PrismaService } from '../prisma/prisma.service.js'

/** Gives a lease back; does nothing once somebody else holds it. */
export type ReleaseLease = () => Promise<void>

/** Exclusive rights that end by themselves, so a process that dies blocks nobody for long. */
@Injectable()
export class LeaseService {
  constructor(private readonly prisma: PrismaService) {}

  /** Takes the lease of `key`, or returns undefined while another holder has it. */
  async acquire(key: string, seconds: number): Promise<ReleaseLease | undefined> {
    const now = Date.now()
    const lease = { owner: randomUUID(), expiresAt: new Date(now + seconds * 1000) }
    const created = await this.prisma.lease.createMany({
      data: { key, ...lease },
      skipDuplicates: true,
    })
    if (created.count === 0) {
      const taken = await this.prisma.lease.updateMany({
        where: { key, expiresAt: { lte: new Date(now) } },
        data: lease,
      })
      if (taken.count === 0) return undefined
    }
    return async () => {
      await this.prisma.lease.deleteMany({ where: { key, owner: lease.owner } })
    }
  }
}
