import { vi } from 'vitest'

/** @param {string} type @param {Buffer} [payload] */
const box = (type, payload = Buffer.alloc(0)) => {
  const header = Buffer.alloc(8)
  header.writeUInt32BE(8 + payload.length, 0)
  header.write(type, 4, 'latin1')
  return Buffer.concat([header, payload])
}

/**
 * A synthetic fMP4 with a global `sidx` listing the given fragment sizes, 48 kHz timescale.
 * @param {number[]} fragmentSizes
 * @param {number} [durationTicks]
 */
export const fakeRendition = (fragmentSizes, durationTicks = 196608) => {
  const head = Buffer.alloc(24)
  head.writeUInt32BE(1, 4)
  head.writeUInt32BE(48000, 8)
  head.writeUInt16BE(fragmentSizes.length, 22)

  const refs = Buffer.concat(
    fragmentSizes.map((size) => {
      const entry = Buffer.alloc(12)
      entry.writeUInt32BE(size, 0)
      entry.writeUInt32BE(durationTicks, 4)
      return entry
    }),
  )

  return Buffer.concat([
    box('ftyp', Buffer.alloc(16)),
    box('moov', Buffer.alloc(64)),
    box('sidx', Buffer.concat([head, refs])),
    Buffer.alloc(fragmentSizes.reduce((total, size) => total + size, 0)),
  ])
}

/** A `fs.open` handle over an in-memory buffer. @param {Buffer} data */
export const fileHandle = (data) => ({
  stat: vi.fn().mockResolvedValue({ size: data.length }),
  read: vi.fn().mockImplementation(async (target, offset, length, position) => {
    const available = Math.max(0, Math.min(length, data.length - position))
    data.copy(target, offset, position, position + available)
    return { bytesRead: available }
  }),
  close: vi.fn().mockResolvedValue(undefined),
})
