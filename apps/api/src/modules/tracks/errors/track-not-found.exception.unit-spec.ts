import { describe, expect, it } from '@jest/globals'
import { HttpStatus } from '@nestjs/common'
import { TrackNotFoundException } from './track-not-found.exception'

describe('TrackNotFoundException', () => {
  it('is a 404 keyed for translation that carries the missing track id', () => {
    const error = new TrackNotFoundException('track-42')

    expect(error.getStatus()).toBe(HttpStatus.NOT_FOUND)
    expect(error.key).toBe('errors.track.not_found')
    expect(error.getResponse()).toEqual({
      message: 'errors.track.not_found',
      args: { id: 'track-42' },
    })
  })
})
