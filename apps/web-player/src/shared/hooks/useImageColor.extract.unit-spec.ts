import { renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { useImageColor } from './useImageColor'
import {
  FakeImage,
  image,
  installCanvas,
  installImage,
  load,
  type Pixel,
  pixels,
  resetFakes,
} from './useImageColor.fixtures'

/** Loads one image whose canvas holds `data` and returns the hook's colour. */
async function colourOf(data: Uint8ClampedArray) {
  installCanvas(data)
  const { result } = renderHook(() => useImageColor('cover.jpg'))
  await load(image(0))
  return result.current
}

const ORANGE: Pixel = [200, 100, 50]
const RED: Pixel = [200, 0, 0]

describe('useImageColor colour extraction', () => {
  beforeEach(installImage)
  afterEach(resetFakes)

  it('draws the loaded image onto an 80x80 canvas', async () => {
    const ctx = installCanvas(pixels([ORANGE, 1]))
    renderHook(() => useImageColor('cover.jpg'))
    await load(image(0))

    expect(ctx.drawImage).toHaveBeenCalledWith(image(0), 0, 0, 80, 80)
  })

  it('returns the dominant colour at half brightness', async () => {
    expect(await colourOf(pixels([ORANGE, 1]))).toEqual([100, 50, 25])
  })

  it.each<[string, Pixel]>([
    ['red', [100, 40, 40]],
    ['green', [40, 200, 40]],
    ['blue', [40, 40, 200]],
  ])('keeps a %s-heavy pixel of medium brightness', async (_, pixel) => {
    const expected = pixel.map((c) => Math.round(c * 0.5))
    expect(await colourOf(pixels([pixel, 1]))).toEqual(expected)
  })

  it('ignores pixels darker than brightness 25', async () => {
    expect(await colourOf(pixels([[60, 0, 0], 10], [ORANGE, 1]))).toEqual([
      100, 50, 25,
    ])
  })

  it('ignores pixels brighter than brightness 220', async () => {
    expect(await colourOf(pixels([[255, 255, 230], 10], [ORANGE, 1]))).toEqual([
      100, 50, 25,
    ])
  })

  it('keeps pixels exactly at brightness 25 and 220', async () => {
    expect(await colourOf(pixels([[75, 0, 0], 1]))).toEqual([38, 0, 0])
    resetFakes()
    installImage()
    expect(await colourOf(pixels([[220, 220, 220], 1]))).toEqual([
      110, 110, 110,
    ])
  })

  it.each<[string, Pixel]>([
    ['red', [201, 100, 50]],
    ['green', [200, 101, 50]],
    ['blue', [200, 100, 51]],
  ])(
    'groups pixels differing slightly in %s into one averaged bucket',
    async (_, near) => {
      const colour = await colourOf(pixels([ORANGE, 1], [near, 1], [RED, 1]))
      expect(colour).toEqual([100, 50, 25])
    },
  )

  it('prefers a saturated colour over a more frequent grey', async () => {
    expect(await colourOf(pixels([[100, 100, 100], 3], [RED, 1]))).toEqual([
      100, 0, 0,
    ])
  })

  it('prefers a frequent muted colour over a single saturated pixel', async () => {
    expect(await colourOf(pixels([[50, 40, 30], 3], [RED, 1]))).toEqual([
      25, 20, 15,
    ])
  })

  it('keeps the first bucket when two buckets score the same', async () => {
    expect(await colourOf(pixels([ORANGE, 1], [[50, 100, 200], 1]))).toEqual([
      100, 50, 25,
    ])
  })
})

describe('useImageColor extraction fallbacks', () => {
  beforeEach(installImage)
  afterEach(resetFakes)

  async function expectNeutralRetry(data: Uint8ClampedArray | null) {
    const ctx = installCanvas(data)
    const { result } = renderHook(() => useImageColor('cover.jpg'))
    await load(image(0))
    return { ctx, result }
  }

  it('retries without CORS when no 2D context is available', async () => {
    const { result } = await expectNeutralRetry(null)

    expect(FakeImage.created).toHaveLength(2)
    expect(result.current).toEqual([20, 20, 20])
  })

  it('retries when every pixel is too dark or too bright', async () => {
    await expectNeutralRetry(pixels([[0, 0, 0], 4], [[255, 255, 255], 4]))

    expect(FakeImage.created).toHaveLength(2)
  })

  it('retries when reading the canvas throws', async () => {
    const ctx = installCanvas(pixels([ORANGE, 1]))
    ctx.getImageData.mockImplementation(() => {
      throw new Error('tainted canvas')
    })
    const { result } = renderHook(() => useImageColor('cover.jpg'))
    await load(image(0))

    expect(FakeImage.created).toHaveLength(2)
    await load(image(1))
    expect(result.current).toEqual([20, 20, 20])
  })
})
