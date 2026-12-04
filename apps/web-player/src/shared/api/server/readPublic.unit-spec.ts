import { describe, expect, it } from 'vitest'
import { z } from 'zod'
import { readPublic } from './readPublic'

const schema = z.object({ id: z.string() })
const read = (status: number, data?: unknown) =>
  readPublic({ data, response: new Response(null, { status }), schema })

describe('readPublic', () => {
  it('returns the record', () => {
    expect(read(200, { id: 'a' })).toEqual({ id: 'a' })
  })

  it.each([
    ['a 404', 404],
    ['a malformed id', 400],
    ['an empty 200', 200],
  ])('reads %s as no such record', (_label, status) => {
    expect(read(status)).toBeNull()
  })

  it.each([429, 500, 503])('never reads a %i as a missing record', (status) => {
    expect(() => read(status)).toThrow()
  })
})
