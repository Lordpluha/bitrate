import { describe, expect, it } from '@jest/globals'
import { artistListWhere } from './artist-list.where'

describe('artistListWhere', () => {
  it('leaves verification unfiltered when no verified flag is given', () => {
    expect(Object.keys(artistListWhere({}))).not.toContain('verified')
  })

  it('filters by an explicit unverified flag', () => {
    expect(artistListWhere({ verified: false })).toMatchObject({ verified: false })
  })
})
