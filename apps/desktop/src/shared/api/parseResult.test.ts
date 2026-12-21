import { describe, expect, it } from 'vitest'
import { z } from 'zod'
import { ApiError } from './ApiError'
import { parseResult } from './parseResult'

const schema = z.object({ id: z.string() })

describe('parseResult', () => {
  it('returns the validated data of a successful call', () => {
    const result = { data: { id: 't1', extra: 1 }, response: new Response(null, { status: 200 }) }
    expect(parseResult(result, schema)).toEqual({ id: 't1' })
  })

  it('rejects data that does not match the schema', () => {
    const result = { data: { id: 1 }, response: new Response(null, { status: 200 }) }
    expect(() => parseResult(result, schema)).toThrow(z.ZodError)
  })

  it('throws the API error of a failed call', () => {
    const result = { error: { message: 'Gone' }, response: new Response(null, { status: 410 }) }
    expect(() => parseResult(result, schema)).toThrow(ApiError)
  })
})
