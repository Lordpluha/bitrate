import { describe, expect, it } from 'vitest'
import { greetingKey } from './greetingKey'

describe('greetingKey', () => {
  it.each([
    [0, 'content.home.evening'],
    [4, 'content.home.evening'],
    [5, 'content.home.morning'],
    [11, 'content.home.morning'],
    [12, 'content.home.afternoon'],
    [17, 'content.home.afternoon'],
    [18, 'content.home.evening'],
    [23, 'content.home.evening'],
  ])('greets hour %i with %s', (hour, key) => {
    expect(greetingKey(hour)).toBe(key)
  })
})
