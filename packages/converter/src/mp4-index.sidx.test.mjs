import { describe, expect, it } from 'vitest'

import { sidxBox, sidxPayload } from './__fixtures__/mp4-index.mjs'
import { parseSidx } from './mp4-index.mjs'

/** Parses a standalone sidx box laid out at byte 0. */
const parse = (input) => {
  const data = sidxBox(input)
  return parseSidx(data, { payload: 8, end: data.length })
}

describe('parseSidx box bounds', () => {
  const data = sidxBox({ entries: [[100, 10]] })

  it('parses a sidx whose payload starts at byte 0', () => {
    const raw = sidxPayload({ entries: [[100, 10]] })

    expect(parseSidx(raw, { payload: 0, end: raw.length }).fragments).toEqual([
      { startTicks: 0, durationTicks: 10, offset: raw.length, length: 100 },
    ])
  })

  it('accepts a version 0 header with no references and no spare bytes', () => {
    const empty = sidxBox({ entries: [] })

    expect(parseSidx(empty, { payload: 8, end: 32 })).toEqual({ timescale: 48000, fragments: [] })
  })

  it.each([
    ['a fractional payload', { payload: 0.5, end: data.length }],
    ['a fractional end', { payload: 8, end: data.length - 0.5 }],
    ['a negative payload', { payload: -1, end: data.length }],
    ['an end past the data', { payload: 8, end: data.length + 12 }],
    ['fewer than 24 payload bytes', { payload: 8, end: 31 }],
  ])('rejects %s', (_label, bounds) => {
    expect(() => parseSidx(data, bounds)).toThrow('Invalid or truncated sidx box')
  })
})

describe('parseSidx header', () => {
  it('rejects an unknown version', () => {
    expect(() => parse({ version: 2 })).toThrow('Unsupported sidx version: 2')
  })

  it('rejects a version 1 header shorter than 32 bytes', () => {
    const data = sidxBox({ version: 1 })

    expect(() => parseSidx(data, { payload: 8, end: 36 })).toThrow('Truncated sidx header')
  })

  it('rejects a zero timescale', () => {
    expect(() => parse({ timescale: 0, entries: [[100, 10]] })).toThrow(
      'sidx timescale must be positive',
    )
  })

  it('reads 64-bit times and offsets from a version 1 header', () => {
    const data = sidxBox({
      version: 1,
      earliest: 1000,
      firstOffset: 50,
      entries: [
        [100, 10],
        [200, 20],
      ],
    })

    expect(parseSidx(data, { payload: 8, end: data.length })).toEqual({
      timescale: 48000,
      fragments: [
        { startTicks: 1000, durationTicks: 10, offset: data.length + 50, length: 100 },
        { startTicks: 1010, durationTicks: 20, offset: data.length + 150, length: 200 },
      ],
    })
  })

  it('rejects 64-bit values beyond the safe integer range', () => {
    expect(() => parse({ version: 1, earliest: 2n ** 53n + 2n, entries: [[100, 10]] })).toThrow(
      'sidx 64-bit values exceed JavaScript safe integer range',
    )
  })
})

describe('parseSidx references', () => {
  it('measures the first offset from the end of the sidx box', () => {
    const data = sidxBox({ firstOffset: 100, entries: [[500, 10]] })

    expect(parseSidx(data, { payload: 8, end: data.length }).fragments[0].offset).toBe(
      data.length + 100,
    )
  })

  it('rejects a reference count larger than the box holds', () => {
    expect(() => parse({ entries: [[100, 10]], referenceCount: 2 })).toThrow(
      'Truncated sidx references',
    )
  })

  it.each([
    ['an empty fragment', [0, 10]],
    ['a zero-duration fragment', [100, 0]],
  ])('rejects %s', (_label, entry) => {
    expect(() => parse({ entries: [entry] })).toThrow(
      'sidx fragment length and duration must be positive',
    )
  })

  it('rejects a fragment ending beyond the safe integer range', () => {
    const input = { version: 1, firstOffset: 2n ** 53n - 10n, entries: [[100, 10]] }

    expect(() => parse(input)).toThrow('sidx byte offset is unsafe')
  })
})
