import { describe, expect, it } from 'vitest'

import { box, extendedHeader, freeBoxes } from './__fixtures__/mp4-index.mjs'
import { readBoxes } from './mp4-index.mjs'

describe('readBoxes extended sizes', () => {
  it('reads a box whose size is stored in the 64-bit extended field', () => {
    const data = Buffer.concat([box('ftyp'), extendedHeader('mdat', 0, 24), Buffer.alloc(8)])

    expect(readBoxes(data)).toEqual([
      { type: 'ftyp', start: 0, end: 8, payload: 8 },
      { type: 'mdat', start: 8, end: 32, payload: 24 },
    ])
  })

  it('accepts an extended header that ends exactly at the scan end', () => {
    const data = Buffer.concat([box('ftyp'), extendedHeader('free', 0, 16)])

    expect(readBoxes(data)).toEqual([
      { type: 'ftyp', start: 0, end: 8, payload: 8 },
      { type: 'free', start: 8, end: 24, payload: 24 },
    ])
  })

  it('rejects an extended header cut off before its 64-bit size', () => {
    const data = Buffer.concat([box('ftyp'), extendedHeader('mdat', 0, 24).subarray(0, 12)])

    expect(() => readBoxes(data)).toThrow('Truncated extended MP4 box header')
  })

  it('rejects an extended size larger than the data', () => {
    const data = Buffer.concat([extendedHeader('mdat', 1, 24), Buffer.alloc(8)])

    expect(() => readBoxes(data)).toThrow('Invalid mdat MP4 box size')
  })
})

describe('readBoxes size validation', () => {
  it('rejects a declared size smaller than the box header', () => {
    const data = box('ftyp')
    data.writeUInt32BE(4, 0)

    expect(() => readBoxes(data)).toThrow('Invalid ftyp MP4 box size')
  })

  it('treats size 0 as a box running to the end of the scan', () => {
    const data = Buffer.concat([box('ftyp'), Buffer.alloc(24)])
    data.write('mdat', 12, 'latin1')

    expect(readBoxes(data).at(-1)).toEqual({ type: 'mdat', start: 8, end: 32, payload: 16 })
  })
})

describe('readBoxes scan bounds', () => {
  const data = Buffer.concat([box('ftyp'), box('moov')])

  it('reads only the requested sub-range', () => {
    expect(readBoxes(data, 8, 16)).toEqual([{ type: 'moov', start: 8, end: 16, payload: 16 }])
  })

  it('rejects a negative start', () => {
    expect(() => readBoxes(data, -1)).toThrow('Invalid MP4 box scan bounds')
  })

  it('rejects a fractional start', () => {
    expect(() => readBoxes(data, 0.5)).toThrow('Invalid MP4 box scan bounds')
  })

  it('rejects a fractional end', () => {
    expect(() => readBoxes(data, 0, 15.5)).toThrow('Invalid MP4 box scan bounds')
  })

  it('rejects an end past the data', () => {
    expect(() => readBoxes(data, 0, data.length + 1)).toThrow('Invalid MP4 box scan bounds')
  })
})

describe('readBoxes top-level box limit', () => {
  it('accepts exactly 4096 top-level boxes', () => {
    expect(readBoxes(freeBoxes(4096))).toHaveLength(4096)
  })

  it('rejects more than 4096 top-level boxes', () => {
    expect(() => readBoxes(freeBoxes(4097))).toThrow('Too many top-level MP4 boxes')
  })
})
