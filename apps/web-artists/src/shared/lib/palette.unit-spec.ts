import { describe, expect, it } from 'vitest'
import { pickPalette } from './palette'

const pixel = (r: number, g: number, b: number, a = 255) => [r, g, b, a]

describe('pickPalette', () => {
  it('orders colours by how much vivid area they cover', () => {
    const pixels = [
      ...pixel(240, 40, 40),
      ...pixel(240, 40, 40),
      ...pixel(240, 40, 40),
      ...pixel(40, 80, 240),
    ]
    expect(pickPalette(pixels, 2)).toEqual(['rgb(240 40 40)', 'rgb(40 80 240)'])
  })

  it('ignores grey, near-black, near-white and transparent pixels', () => {
    const pixels = [
      ...pixel(128, 128, 128),
      ...pixel(10, 5, 5),
      ...pixel(252, 250, 255),
      ...pixel(240, 40, 40, 0),
    ]
    expect(pickPalette(pixels)).toEqual([])
  })

  it('averages the pixels within one hue', () => {
    expect(
      pickPalette([...pixel(200, 40, 40), ...pixel(220, 60, 60)], 1),
    ).toEqual(['rgb(210 50 50)'])
  })

  it('keeps the heaviest colours first, whatever their hue order', () => {
    const pixels = [
      ...pixel(240, 40, 40),
      ...pixel(40, 240, 40),
      ...pixel(40, 240, 40),
      ...pixel(40, 240, 40),
      ...pixel(40, 40, 240),
      ...pixel(40, 40, 240),
    ]
    expect(pickPalette(pixels)).toEqual([
      'rgb(40 240 40)',
      'rgb(40 40 240)',
      'rgb(240 40 40)',
    ])
    expect(pickPalette(pixels, 2)).toEqual(['rgb(40 240 40)', 'rgb(40 40 240)'])
  })

  it('keeps one colour per twelfth of the colour wheel', () => {
    const wheel = [
      [240, 40, 40],
      [240, 140, 40],
      [240, 240, 40],
      [140, 240, 40],
      [40, 240, 40],
      [40, 240, 140],
      [40, 240, 240],
      [40, 140, 240],
      [40, 40, 240],
      [140, 40, 240],
      [240, 40, 240],
      [240, 40, 140],
    ]
    const pixels = wheel.flatMap(([r = 0, g = 0, b = 0]) => pixel(r, g, b))
    expect(pickPalette(pixels, 12)).toEqual(
      wheel.map(([r, g, b]) => `rgb(${r} ${g} ${b})`),
    )
  })

  it('counts half-transparent pixels from an alpha of 128', () => {
    expect(pickPalette(pixel(240, 40, 40, 128))).toEqual(['rgb(240 40 40)'])
    expect(pickPalette(pixel(240, 40, 40, 127))).toEqual([])
  })

  it('ignores faintly tinted pixels and keeps those at the saturation limit', () => {
    expect(pickPalette(pixel(200, 180, 180))).toEqual([])
    expect(pickPalette(pixel(200, 156, 156))).toEqual(['rgb(200 156 156)'])
  })

  it('keeps pixels exactly at the brightness limits and drops those beyond', () => {
    expect(pickPalette(pixel(45.9, 10, 10))).toEqual(['rgb(46 10 10)'])
    expect(pickPalette(pixel(247.35, 40, 40))).toEqual(['rgb(247 40 40)'])
    expect(pickPalette(pixel(255, 40, 40))).toEqual([])
    expect(pickPalette(pixel(40, 10, 10))).toEqual([])
  })
})
