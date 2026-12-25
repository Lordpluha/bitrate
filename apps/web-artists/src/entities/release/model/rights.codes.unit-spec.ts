import { describe, expect, it } from 'vitest'
import {
  formatIsrc,
  isValidUpc,
  normalizeIsrc,
  releaseNoticeSchema,
} from './rights'

const TRACK_ID = '019a0000-0000-7000-8000-000000000301'

describe('release notices', () => {
  it('parses both notice kinds', () => {
    expect(releaseNoticeSchema.parse({ code: 'UPC_MISSING' })).toEqual({
      code: 'UPC_MISSING',
    })
    expect(
      releaseNoticeSchema.parse({ code: 'ISRC_MISSING', trackId: TRACK_ID }),
    ).toEqual({ code: 'ISRC_MISSING', trackId: TRACK_ID })
  })

  it('rejects an unknown notice code', () => {
    expect(releaseNoticeSchema.safeParse({ code: 'NOPE' }).success).toBe(false)
  })
})

describe('isValidUpc', () => {
  it('rejects values that are not 12 or 13 digits', () => {
    expect(isValidUpc('abc')).toBe(false)
    expect(isValidUpc('')).toBe(false)
  })

  it('rejects a 14-digit code even when its check digit is right', () => {
    // As a GTIN-14 the leading zero keeps the check digit valid.
    expect(isValidUpc('00036000291452')).toBe(false)
  })

  it('rejects a valid barcode wrapped in other characters', () => {
    expect(isValidUpc('x036000291452')).toBe(false)
    expect(isValidUpc('036000291452x')).toBe(false)
  })
})

describe('normalizeIsrc', () => {
  it('accepts compact codes with surrounding whitespace', () => {
    expect(normalizeIsrc('  usrc17607839 ')).toBe('USRC17607839')
    expect(normalizeIsrc(' US-RC1-76-07839\n')).toBe('USRC17607839')
  })

  it('rejects compact codes with extra leading or trailing characters', () => {
    expect(normalizeIsrc('XUSRC17607839')).toBeNull()
    expect(normalizeIsrc('USRC176078391')).toBeNull()
  })

  it('rejects hyphenated codes with stray hyphens at either end', () => {
    expect(normalizeIsrc('-US-RC1-76-07839')).toBeNull()
    expect(normalizeIsrc('US-RC1-76-07839-')).toBeNull()
  })
})

describe('formatIsrc', () => {
  it('splits a stored ISRC into its readable groups', () => {
    expect(formatIsrc('USRC17607839')).toBe('US-RC1-76-07839')
  })

  it('round-trips through normalizeIsrc', () => {
    expect(normalizeIsrc(formatIsrc('GBAYE0601498'))).toBe('GBAYE0601498')
  })
})
