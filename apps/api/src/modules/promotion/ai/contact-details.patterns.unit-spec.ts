import { describe, expect, it } from '@jest/globals'
import { findContactDetails } from './contact-details'

describe('findContactDetails patterns', () => {
  it.each([
    ['Tickets: http://tix.example/abc', ['url']],
    ['Open www.tix.example now', ['url']],
    ['0671234567', ['phone']],
    ['Call 067 123 45 67', ['phone']],
    ['Follow @2025', ['handle']],
  ])('finds the contact detail in %j', (text, expected) => {
    expect(findContactDetails(text)).toEqual(expected)
  })

  it('removes a whole link, so a path inside it is not a handle', () => {
    expect(findContactDetails('https://linktr.ee/@demoartist')).toEqual(['url'])
    expect(findContactDetails('www.tix.example/@demoartist')).toEqual(['url'])
  })

  it.each(['Track 128 of 300', 'Say hi @x'])(
    'passes %j, which carries no contact detail',
    (text) => {
      expect(findContactDetails(text)).toEqual([])
    },
  )
})
