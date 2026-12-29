import { describe, expect, it } from 'vitest'
import { readStringField } from './read-string-field.js'

describe('readStringField', () => {
  it('returns the trimmed value of a string field', () => {
    expect(readStringField({ query: '  delete account  ' }, 'query')).toBe('delete account')
  })

  it('ignores inputs that are not objects', () => {
    expect(readStringField('query', 'length')).toBeUndefined()
    expect(readStringField(42, 'query')).toBeUndefined()
    expect(readStringField(undefined, 'query')).toBeUndefined()
    expect(readStringField(null, 'query')).toBeUndefined()
  })

  it('ignores a missing field', () => {
    expect(readStringField({ q: 'x' }, 'query')).toBeUndefined()
  })

  it('ignores a field that is not a string', () => {
    expect(readStringField({ query: 42 }, 'query')).toBeUndefined()
    expect(readStringField({ query: null }, 'query')).toBeUndefined()
  })

  it('treats an empty or blank string as missing', () => {
    expect(readStringField({ query: '' }, 'query')).toBeUndefined()
    expect(readStringField({ query: ' \n\t ' }, 'query')).toBeUndefined()
  })
})
