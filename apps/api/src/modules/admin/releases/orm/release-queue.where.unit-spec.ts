import { describe, expect, it } from '@jest/globals'
import { ADMIN_REVIEWED_STATUSES } from '../dtos/release-review.dto'
import { releaseQueueWhere } from './release-queue.where'

const PAGE = { page: 1, limit: 20 }

describe('releaseQueueWhere', () => {
  it('filters live releases by the one chosen status when there is no search', () => {
    expect(releaseQueueWhere({ ...PAGE, status: 'REJECTED' })).toEqual({
      deletedAt: null,
      status: 'REJECTED',
    })
  })

  it('expands ALL to every status a reviewer can see', () => {
    expect(releaseQueueWhere({ ...PAGE, status: 'ALL' })).toEqual({
      deletedAt: null,
      status: { in: [...ADMIN_REVIEWED_STATUSES] },
    })
  })

  it('matches the search against the title or the artist handle, ignoring case', () => {
    expect(releaseQueueWhere({ ...PAGE, status: 'SUBMITTED', q: 'Dawn' })).toEqual({
      deletedAt: null,
      status: 'SUBMITTED',
      OR: [
        { title: { contains: 'Dawn', mode: 'insensitive' } },
        { owner: { username: { contains: 'Dawn', mode: 'insensitive' } } },
      ],
    })
  })
})
