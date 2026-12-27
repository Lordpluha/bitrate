import { describe, expect, it } from '@jest/globals'
import { noContactDetails } from './no-contact-details'

describe('noContactDetails', () => {
  it('trims the text before checking it', () => {
    expect(noContactDetails(5).parse('  short  ')).toBe('short')
  })

  it('refuses text that is only whitespace', () => {
    expect(noContactDetails(5).safeParse('   ').success).toBe(false)
  })
})
