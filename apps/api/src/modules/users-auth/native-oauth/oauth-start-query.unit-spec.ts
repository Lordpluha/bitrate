import { describe, expect, it } from '@jest/globals'
import { acceptanceOf } from './oauth-start-query'

describe('acceptanceOf', () => {
  it('reads the documents as accepted only from the literal true', () => {
    expect(acceptanceOf({ acceptLegal: 'true' })).toEqual({ acceptLegal: true })
    expect(acceptanceOf({ acceptLegal: '1' })).toEqual({ acceptLegal: false })
    expect(acceptanceOf({})).toEqual({ acceptLegal: false })
  })

  it('asks to restore the account only when told to', () => {
    expect(acceptanceOf({ acceptLegal: 'true', restoreAccount: 'true' })).toEqual({
      acceptLegal: true,
      restoreAccount: true,
    })
    expect(acceptanceOf({ restoreAccount: 'yes' })).toEqual({ acceptLegal: false })
  })
})
