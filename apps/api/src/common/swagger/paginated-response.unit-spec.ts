import { describe, expect, it } from '@jest/globals'
import { paginatedResponseSchema } from './paginated-response'

class TrackItem {}

describe('paginatedResponseSchema', () => {
  it('describes a page of the given item type with its pagination fields', () => {
    expect(paginatedResponseSchema(TrackItem)).toEqual({
      type: 'object',
      required: ['data', 'total', 'page', 'limit'],
      properties: {
        data: { type: 'array', items: { $ref: '#/components/schemas/TrackItem' } },
        total: { type: 'integer', minimum: 0 },
        page: { type: 'integer', minimum: 1 },
        limit: { type: 'integer', minimum: 1 },
      },
    })
  })
})
