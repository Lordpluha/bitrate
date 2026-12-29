import { describe, expect, it } from '@jest/globals'
import { NotFoundException } from '@nestjs/common'
import { RECOMMENDATION_ERRORS } from '../errors'
import { ParseKindPipe } from './parse-kind.pipe'
import { TASTE_EXCLUSION_KINDS } from './taste-params'

describe('ParseKindPipe', () => {
  const pipe = new ParseKindPipe(TASTE_EXCLUSION_KINDS)

  it.each([
    ['playlists', 'PLAYLIST'],
    ['albums', 'ALBUM'],
    ['tracks', 'TRACK'],
  ])('maps the %s segment to %s', (segment, kind) => {
    expect(pipe.transform(segment)).toBe(kind)
  })

  it.each(['artists', 'toString', ''])('answers 404 for the unknown segment "%s"', (segment) => {
    expect(() => pipe.transform(segment)).toThrow(
      new NotFoundException(RECOMMENDATION_ERRORS.ENTITY_NOT_FOUND),
    )
  })
})
