import { describe, expect, it } from 'vitest'

import { box, buildFile, fileHandle, freeBoxes, sidxBox } from './__fixtures__/mp4-index.mjs'
import {
  assertAlignedRenditions,
  buildFragmentIndex,
  buildFragmentIndexFromFile,
} from './mp4-index.mjs'

const MAX_SIDX_BYTES = 16 * 1024 * 1024

/** Resolves the index the way the packager does: through a file handle. */
const fromFile = (data, fileSize = data.length) =>
  buildFragmentIndexFromFile(fileHandle(data), fileSize)

describe('buildFragmentIndex validation', () => {
  it('rejects a sidx without fragment references', () => {
    expect(() => buildFragmentIndex(buildFile({ entries: [] }))).toThrow(
      'sidx contains no fragment references',
    )
  })

  it('rejects a fragment that ends after the rendition file', () => {
    const data = buildFile({
      entries: [
        [500, 10],
        [600, 10],
      ],
    }).subarray(0, -1)

    expect(() => buildFragmentIndex(data)).toThrow(
      'sidx fragment points outside the rendition file',
    )
  })

  it('measures the duration from the earliest presentation time', () => {
    const index = buildFragmentIndex(
      buildFile({
        earliest: 1000,
        entries: [
          [500, 4096],
          [600, 4096],
        ],
      }),
    )

    expect(index.fragments[0].startTicks).toBe(1000)
    expect(index.durationTicks).toBe(8192)
  })
})

describe('buildFragmentIndexFromFile header scan', () => {
  it('rejects a file too small to hold a box header', async () => {
    await expect(fromFile(Buffer.alloc(7))).rejects.toThrow('Invalid CMAF file size')
  })

  it('rejects a fractional file size', async () => {
    await expect(fromFile(Buffer.alloc(16), 15.5)).rejects.toThrow('Invalid CMAF file size')
  })

  it('reads a single eight-byte box filling the whole file', async () => {
    await expect(fromFile(box('moov'))).rejects.toThrow(/global_sidx/)
  })

  it('reads a final eight-byte box that ends exactly at the file end', async () => {
    await expect(fromFile(Buffer.concat([box('ftyp'), box('moov')]))).rejects.toThrow(/global_sidx/)
  })

  it('fails on a short read', async () => {
    const handle = { read: async () => ({ bytesRead: 0 }) }

    await expect(buildFragmentIndexFromFile(handle, 64)).rejects.toThrow(
      'Unexpected end of CMAF rendition',
    )
  })

  it('rejects a file without a moov box', async () => {
    const data = Buffer.concat([box('ftyp'), sidxBox({ entries: [[100, 10]] }), Buffer.alloc(100)])

    await expect(fromFile(data)).rejects.toThrow('No moov box: input is not an MP4')
  })

  it('rejects a file without a sidx box', async () => {
    const data = Buffer.concat([box('ftyp'), box('moov', Buffer.alloc(20)), box('mdat')])

    await expect(fromFile(data)).rejects.toThrow(
      'No sidx box: re-encode with -movflags +global_sidx',
    )
  })
})

describe('buildFragmentIndexFromFile limits', () => {
  it('accepts a sidx that is the 4096th top-level box', async () => {
    const data = buildFile({ fillerBoxes: 4093, entries: [[500, 10]] })

    await expect(fromFile(data)).resolves.toMatchObject({ durationTicks: 10 })
  })

  it('rejects more than 4096 top-level boxes', async () => {
    await expect(fromFile(freeBoxes(4097))).rejects.toThrow('Too many top-level MP4 boxes')
  })

  /** ftyp + moov + a sidx header declaring `size`; the sidx body is never written. */
  const oversizedSidx = (size) => {
    const header = box('sidx', Buffer.alloc(8))
    header.writeUInt32BE(size, 0)
    const data = Buffer.concat([box('ftyp'), box('moov'), header])
    return { data, fileSize: 16 + size }
  }

  it('rejects a sidx larger than the parser limit', async () => {
    const { data, fileSize } = oversizedSidx(MAX_SIDX_BYTES + 1)

    await expect(fromFile(data, fileSize)).rejects.toThrow('sidx box exceeds the safe parser limit')
  })

  it('reads a sidx exactly at the parser limit', async () => {
    const { data, fileSize } = oversizedSidx(MAX_SIDX_BYTES)

    await expect(fromFile(data, fileSize)).rejects.toThrow('Unexpected end of CMAF rendition')
  })
})

describe('assertAlignedRenditions', () => {
  it('rejects an empty rendition list', () => {
    expect(() => assertAlignedRenditions([])).toThrow('No renditions to validate')
  })
})
