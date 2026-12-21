import { describe, expect, it } from 'vitest'
import { z } from 'zod'
import { isPlanNotFound, readPromotion } from './promotionRequest'

const schema = z.object({ n: z.number() })

const respond = (
  status: number,
  body: { data?: unknown; error?: unknown },
) => ({
  response: new Response(null, { status }),
  ...body,
})

const read = (status: number, body: { data?: unknown; error?: unknown }) =>
  readPromotion(respond(status, body), schema, 'promotion.error.loadPosts')

describe('readPromotion', () => {
  it('returns the parsed data of a successful response', () => {
    expect(read(200, { data: { n: 4, extra: true } })).toEqual({ n: 4 })
  })

  it('throws the fallback key when successful data does not match the schema', () => {
    expect(() => read(200, { data: { n: 'four' } })).toThrow(
      new Error('promotion.error.loadPosts'),
    )
  })

  it('throws the server code when it is a promotion error code', () => {
    expect(() =>
      read(409, { error: { code: 'errors.promotion.quota_used' } }),
    ).toThrow(new Error('errors.promotion.quota_used'))
  })

  it('throws the server code when it is a promotion validation code', () => {
    expect(() =>
      read(400, { error: { code: 'validation.promotion.no_date' } }),
    ).toThrow(new Error('validation.promotion.no_date'))
  })

  it('ignores codes that only end with a promotion prefix', () => {
    expect(() =>
      read(400, { error: { code: 'other.errors.promotion.' } }),
    ).toThrow(new Error('promotion.error.loadPosts'))
    expect(() =>
      read(400, { error: { code: 'other.validation.promotion.' } }),
    ).toThrow(new Error('promotion.error.loadPosts'))
  })

  it('falls back for codes outside the promotion catalog', () => {
    expect(() =>
      read(500, { error: { code: 'errors.release.not_found' } }),
    ).toThrow(new Error('promotion.error.loadPosts'))
  })

  it('reports a disabled feature on 403 without a promotion code', () => {
    expect(() =>
      read(403, { error: { code: 'errors.auth.forbidden' } }),
    ).toThrow(new Error('promotion.error.disabled'))
  })

  it('prefers a promotion code over the 403 message', () => {
    expect(() =>
      read(403, { error: { code: 'errors.promotion.disabled_for_artist' } }),
    ).toThrow(new Error('errors.promotion.disabled_for_artist'))
  })

  it('falls back when the error body has no code', () => {
    expect(() => read(500, { error: { message: 'boom' } })).toThrow(
      new Error('promotion.error.loadPosts'),
    )
  })

  it('throws on a failed response even when its data would parse', () => {
    expect(() => read(500, { data: { n: 1 } })).toThrow(
      new Error('promotion.error.loadPosts'),
    )
  })
})

describe('isPlanNotFound', () => {
  it('recognises the plan-not-found code', () => {
    expect(isPlanNotFound({ code: 'errors.promotion.plan_not_found' })).toBe(
      true,
    )
  })

  it('rejects other codes and malformed bodies', () => {
    expect(isPlanNotFound({ code: 'errors.promotion.quota_used' })).toBe(false)
    expect(isPlanNotFound({ message: 'not found' })).toBe(false)
    expect(isPlanNotFound(undefined)).toBe(false)
  })
})
