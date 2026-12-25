import { describe, expect, it } from 'vitest'
import {
  isrcError,
  parseShares,
  rightsFormSchema,
  upcError,
} from './rights.schema'

describe('rights form issues', () => {
  it('names the missing owner type with its catalog key', () => {
    const result = rightsFormSchema.safeParse({ ownerName: '' })
    expect(result.success).toBe(false)
    expect(result.error?.issues).toEqual([
      expect.objectContaining({
        path: ['ownerType'],
        message: 'editRelease.ownerTypeRequired',
      }),
    ])
  })

  it('points a missing third-party owner at the name field', () => {
    const result = rightsFormSchema.safeParse({
      ownerType: 'OTHER',
      ownerName: '',
    })
    expect(result.error?.issues).toEqual([
      expect.objectContaining({
        path: ['ownerName'],
        message: 'editRelease.ownerNameRequired',
      }),
    ])
  })

  it('accepts a third-party owner with a name', () => {
    expect(
      rightsFormSchema.safeParse({ ownerType: 'OTHER', ownerName: 'Label' })
        .success,
    ).toBe(true)
  })
})

describe('upcError', () => {
  it('leaves an empty or blank code alone', () => {
    expect(upcError('')).toBeNull()
    expect(upcError('   ')).toBeNull()
  })

  it('accepts a valid code, even with surrounding spaces', () => {
    expect(upcError('036000291452')).toBeNull()
    expect(upcError(' 036000291452 ')).toBeNull()
  })

  it('flags a code with a wrong check digit', () => {
    expect(upcError('036000291453')).toBe('editRelease.upcInvalid')
  })
})

describe('isrcError', () => {
  it('leaves an empty or blank code alone', () => {
    expect(isrcError('')).toBeNull()
    expect(isrcError('   ')).toBeNull()
  })

  it('accepts a valid code, even with surrounding spaces', () => {
    expect(isrcError('USRC17607839')).toBeNull()
    expect(isrcError(' US-RC1-76-07839 ')).toBeNull()
  })

  it('flags a malformed code', () => {
    expect(isrcError('NOT-AN-ISRC')).toBe('release.error.isrcInvalid')
  })
})

describe('parseShares blank rows', () => {
  it('skips a row of spaces instead of rejecting the list', () => {
    expect(parseShares({ a: '100', b: '   ' })).toEqual([
      { contributorId: 'a', shareBasisPoints: 10_000 },
    ])
  })
})
