import { describe, expect, it } from '@jest/globals'
import { redactProcessingText } from './redact'

const wide = { keep: 'head', maxBytes: 1_024 } as const

describe('redactProcessingText — patterns', () => {
  it('collapses a path that starts directly at a tracks/ segment', () => {
    expect(redactProcessingText('missing /tracks/track-1/a.opus', wide)).toBe(
      'missing <tracks>/track-1/a.opus',
    )
  })

  it('collapses every directory above the tracks/ segment', () => {
    expect(redactProcessingText('missing /srv/data/bitrate/tracks/track-1', wide)).toBe(
      'missing <tracks>/track-1',
    )
  })

  it('redacts a plain-http presigned URL', () => {
    const url = 'http://minio.local/bucket/a.opus?X-Amz-Signature=deadbeef'

    expect(redactProcessingText(`fetch ${url}`, wide)).toBe('fetch <presigned-url host>')
  })

  it.each([
    ['PASSWORD=hunter2', 'PASSWORD=<redacted>'],
    ['DB_PASSWORD=hunter2', 'DB_PASSWORD=<redacted>'],
    ['GITHUB_TOKEN=ghp_1', 'GITHUB_TOKEN=<redacted>'],
    ['SECRET_KEY=abc', 'SECRET_KEY=<redacted>'],
    ['JWT_SECRET_VALUE=abc', 'JWT_SECRET_VALUE=<redacted>'],
  ])('masks the credential-shaped pair %s', (input, expected) => {
    expect(redactProcessingText(`env ${input} done`, wide)).toBe(`env ${expected} done`)
  })
})

describe('redactProcessingText — truncation', () => {
  it('keeps the first bytes when asked for the head', () => {
    expect(redactProcessingText('abcdefghij', { keep: 'head', maxBytes: 3 })).toBe('abc')
  })

  it('keeps the last bytes when asked for the tail', () => {
    expect(redactProcessingText('abcdefghij', { keep: 'tail', maxBytes: 3 })).toBe('hij')
  })

  it('returns text exactly at the byte limit unchanged, even when it is not valid UTF-8', () => {
    // A lone surrogate encodes to three replacement bytes; only the untouched path keeps it.
    const loneSurrogate = '\uD800'

    expect(redactProcessingText(loneSurrogate, { keep: 'head', maxBytes: 3 })).toBe(loneSurrogate)
  })

  it('returns text under the byte limit unchanged, even when it is not valid UTF-8', () => {
    const loneSurrogate = '\uD800'

    expect(redactProcessingText(loneSurrogate, { keep: 'tail', maxBytes: 10 })).toBe(loneSurrogate)
  })
})
