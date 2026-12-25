import { renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { useImageColor } from './useImageColor'
import {
  FakeImage,
  fail,
  image,
  installCanvas,
  installImage,
  load,
  type Pixel,
  pixels,
  resetFakes,
} from './useImageColor.fixtures'

type Props = { src: string | undefined }

const renderColour = (src: string | undefined) =>
  renderHook((props: Props) => useImageColor(props.src), {
    initialProps: { src },
  })

const ORANGE: Pixel = [200, 100, 50]

describe('useImageColor loading', () => {
  beforeEach(() => {
    installImage()
    installCanvas(pixels([ORANGE, 1]))
  })
  afterEach(resetFakes)

  it('starts with the neutral colour', () => {
    const { result } = renderColour('cover.jpg')

    expect(result.current).toEqual([20, 20, 20])
  })

  it('loads nothing without a source', () => {
    renderColour(undefined)

    expect(FakeImage.created).toHaveLength(0)
  })

  it('first requests the image with CORS', async () => {
    const { result } = renderColour('cover.jpg')

    expect(image(0).crossOrigin).toBe('anonymous')
    expect(image(0).src).toBe('cover.jpg')
    await load(image(0))
    expect(result.current).toEqual([100, 50, 25])
    expect(FakeImage.created).toHaveLength(1)
  })

  it('retries without CORS after a failed load and uses that colour', async () => {
    const { result } = renderColour('cover.jpg')
    await fail(image(0))

    expect(image(1).crossOrigin).toBeNull()
    expect(image(1).src).toBe('cover.jpg')
    expect(result.current).toEqual([20, 20, 20])

    await load(image(1))
    expect(result.current).toEqual([100, 50, 25])
  })

  it.each<[string, Pixel]>([
    ['red', [60, 40, 40]],
    ['green', [40, 60, 40]],
    ['blue', [40, 40, 60]],
  ])(
    'accepts a colour that differs from neutral only in %s',
    async (_, pixel) => {
      resetFakes()
      installImage()
      installCanvas(pixels([pixel, 1]))
      const { result } = renderColour('cover.jpg')
      await load(image(0))

      expect(FakeImage.created).toHaveLength(1)
      expect(result.current).toEqual(pixel.map((c) => Math.round(c * 0.5)))
    },
  )

  it('reloads when the source changes', async () => {
    const { rerender, result } = renderColour('a.jpg')
    rerender({ src: 'b.jpg' })

    expect(image(1).src).toBe('b.jpg')
    await load(image(1))
    expect(result.current).toEqual([100, 50, 25])
  })

  it('ignores a CORS result that arrives after the source changed', async () => {
    const { rerender, result } = renderColour('a.jpg')
    rerender({ src: 'b.jpg' })
    await load(image(0))

    expect(result.current).toEqual([20, 20, 20])
    expect(FakeImage.created).toHaveLength(2)
  })

  it('ignores a fallback result that arrives after the source changed', async () => {
    const { rerender, result } = renderColour('a.jpg')
    await fail(image(0))
    rerender({ src: 'b.jpg' })
    await load(image(1))

    expect(result.current).toEqual([20, 20, 20])
  })
})
