import { describe, expect, it } from 'vitest'
import { hasContactDetails } from './contactDetails'

describe('hasContactDetails', () => {
  it.each([
    ['an email address', 'write to jane.doe@mail.example'],
    ['an http link', 'http://x'],
    ['an https link', 'https://x'],
    ['a www address', 'www.x'],
    ['a bare domain', 'visit bitrate.fm today'],
    ['a plain phone number', '0123456789'],
    ['a spaced phone number', '+380 67 123 45 67'],
    ['a handle after a space', 'follow @artist'],
    ['a handle at the start', '@artist'],
    ['a numeric handle', 'follow @2024'],
  ])('flags %s', (_case, text) => {
    expect(hasContactDetails(text)).toBe(true)
  })

  it.each([
    ['plain prose', 'A warm record about the sea'],
    ['a short number', 'Track 12345'],
    ['a one-character handle', 'follow @a'],
    ['a domain outside the list', 'mail.example'],
  ])('allows %s', (_case, text) => {
    expect(hasContactDetails(text)).toBe(false)
  })
})
