import { describe, expect, it } from '@jest/globals'
import { detectAllowedImageMime, isAllowedImageBuffer } from './image'

describe('image magic-byte validation', () => {
  it.each([
    [Buffer.from([0x89, 0x50, 0x4e, 0x47]), 'image/png'],
    [Buffer.from([0xff, 0xd8, 0xff, 0x00]), 'image/jpeg'],
    [Buffer.from('GIF89a', 'ascii'), 'image/gif'],
    [Buffer.from('RIFF0000WEBP', 'ascii'), 'image/webp'],
  ])('detects an allowlisted format from content', (header, mime) => {
    expect(detectAllowedImageMime(header)).toBe(mime)
    expect(isAllowedImageBuffer(header)).toBe(true)
  })

  it('rejects HTML even when the client labels it as an image', () => {
    const header = Buffer.from('<script>ale', 'ascii')

    expect(detectAllowedImageMime(header)).toBeNull()
    expect(isAllowedImageBuffer(header)).toBe(false)
  })
})

/** A 12-byte header starting with `bytes`, zero-padded. */
const paddedHeader = (bytes: number[]) => {
  const buf = Buffer.alloc(12)
  Buffer.from(bytes).copy(buf)
  return buf
}

describe('detectAllowedImageMime near misses', () => {
  it.each([
    ['only the last PNG byte', [0x00, 0x00, 0x00, 0x47]],
    ['the first two PNG bytes', [0x89, 0x50, 0x00, 0x00]],
    ['the last three PNG bytes', [0x00, 0x50, 0x4e, 0x47]],
    ['only the first PNG byte', [0x89, 0x00, 0x00, 0x00]],
    ['PNG without its second byte', [0x89, 0x00, 0x4e, 0x47]],
    ['PNG without its third byte', [0x89, 0x50, 0x00, 0x47]],
    ['PNG without its fourth byte', [0x89, 0x50, 0x4e, 0x00]],
    ['only the last JPEG byte', [0x00, 0x00, 0xff]],
    ['only the first JPEG byte', [0xff, 0x00, 0x00]],
    ['JPEG without its first byte', [0x00, 0xd8, 0xff]],
    ['JPEG without its second byte', [0xff, 0x00, 0xff]],
    ['JPEG without its third byte', [0xff, 0xd8, 0x00]],
  ])('rejects a header with %s', (_label, bytes) => {
    expect(detectAllowedImageMime(paddedHeader(bytes))).toBeNull()
  })

  it('detects a GIF87a header', () => {
    expect(detectAllowedImageMime(Buffer.from('GIF87a', 'ascii'))).toBe('image/gif')
  })

  it.each([
    ['a RIFF container that is not WebP', 'RIFF0000WAVE'],
    ['a WEBP marker without a RIFF container', 'XXXX0000WEBP'],
  ])('rejects %s', (_label, text) => {
    expect(detectAllowedImageMime(Buffer.from(text, 'ascii'))).toBeNull()
  })
})
