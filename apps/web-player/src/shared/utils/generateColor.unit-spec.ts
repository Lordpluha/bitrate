import { describe, expect, it } from 'vitest'
import { generateColor } from './generateColor'

describe('generateColor', () => {
  it('derives the hue from every character of the string', () => {
    expect(generateColor('a')).toBe('hsl(97, 60%, 70%)')
    expect(generateColor('ab')).toBe('hsl(225, 60%, 70%)')
  })

  it('is stable for the same string and differs for another', () => {
    expect(generateColor('Luma Vale')).toBe(generateColor('Luma Vale'))
    expect(generateColor('ab')).not.toBe(generateColor('ba'))
  })

  it('uses hue 0 for an empty string', () => {
    expect(generateColor('')).toBe('hsl(0, 60%, 70%)')
  })

  it('applies the given saturation and lightness', () => {
    expect(generateColor('a', 40, 30)).toBe('hsl(97, 40%, 30%)')
  })
})
