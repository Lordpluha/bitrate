/** Builders for synthetic fragmented MP4 bytes used by the mp4-index specs. */

/** Writes a box with a 32-bit size header. @param {string} type @param {Buffer} [payload] */
export const box = (type, payload = Buffer.alloc(0)) => {
  const header = Buffer.alloc(8)
  header.writeUInt32BE(8 + payload.length, 0)
  header.write(type, 4, 'latin1')
  return Buffer.concat([header, payload])
}

/**
 * Writes a box header with `size = 1` and a 64-bit extended size.
 * @param {string} type
 * @param {number} high upper 32 bits of the extended size
 * @param {number} low lower 32 bits of the extended size
 */
export const extendedHeader = (type, high, low) => {
  const header = Buffer.alloc(16)
  header.writeUInt32BE(1, 0)
  header.write(type, 4, 'latin1')
  header.writeUInt32BE(high, 8)
  header.writeUInt32BE(low, 12)
  return header
}

/** `count` empty `free` boxes, eight bytes each. @param {number} count */
export const freeBoxes = (count) => Buffer.concat(Array.from({ length: count }, () => box('free')))

/**
 * @typedef {object} SidxInput
 * @property {number} [version]
 * @property {number} [timescale]
 * @property {number | bigint} [earliest]
 * @property {number | bigint} [firstOffset]
 * @property {[number, number][]} [entries] `[referenced size, duration ticks]` pairs
 * @property {number} [referenceCount] overrides the count written to the header
 */

/** Builds a sidx payload (without the box header). @param {SidxInput} input */
export const sidxPayload = ({
  version = 0,
  timescale = 48000,
  earliest = 0,
  firstOffset = 0,
  entries = [],
  referenceCount = entries.length,
}) => {
  const head = Buffer.alloc(version === 0 ? 20 : 28)
  head.writeUInt8(version, 0)
  head.writeUInt32BE(1, 4) // reference_ID
  head.writeUInt32BE(timescale, 8)
  if (version === 0) {
    head.writeUInt32BE(Number(earliest), 12)
    head.writeUInt32BE(Number(firstOffset), 16)
  } else {
    head.writeBigUInt64BE(BigInt(earliest), 12)
    head.writeBigUInt64BE(BigInt(firstOffset), 20)
  }

  const counts = Buffer.alloc(4)
  counts.writeUInt16BE(referenceCount, 2)

  const refs = entries.map(([size, duration]) => {
    const entry = Buffer.alloc(12)
    entry.writeUInt32BE(size, 0)
    entry.writeUInt32BE(duration, 4)
    return entry
  })

  return Buffer.concat([head, counts, ...refs])
}

/** A complete sidx box. @param {SidxInput} input */
export const sidxBox = (input) => box('sidx', sidxPayload(input))

/**
 * ftyp + moov + optional `free` boxes + sidx + fragment bytes.
 * @param {SidxInput & {fillerBoxes?: number}} input
 */
export const buildFile = ({ fillerBoxes = 0, ...sidx }) => {
  const entries = sidx.entries ?? []
  return Buffer.concat([
    box('ftyp', Buffer.alloc(16)),
    box('moov', Buffer.alloc(100)),
    freeBoxes(fillerBoxes),
    sidxBox(sidx),
    Buffer.alloc(entries.reduce((total, [size]) => total + size, 0)),
  ])
}

/** A FileHandle-like reader that, like a real file, reports short reads at EOF. @param {Buffer} data */
export const fileHandle = (data) => ({
  read: async (target, offset, length, position) => {
    const available = Math.max(0, Math.min(length, data.length - position))
    data.copy(target, offset, position, position + available)
    return { bytesRead: available }
  },
})
