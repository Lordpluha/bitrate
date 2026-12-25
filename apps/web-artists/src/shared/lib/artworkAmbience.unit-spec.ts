import { renderHook } from '@testing-library/react'
import { act } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useArtworkAmbience } from './artworkAmbience'
import { pickPalette } from './palette'

vi.mock('./palette', () => ({ pickPalette: vi.fn() }))

const PROPERTIES = ['--artist-cover-1', '--artist-cover-2', '--artist-cover-3']
const PIXELS = new Uint8ClampedArray([240, 40, 40, 255])

/** An image whose decoding the spec finishes or fails by hand. */
class FakeImage {
  crossOrigin = ''
  decoding = ''
  src = ''
  finish: () => void = () => undefined
  fail: (error: Error) => void = () => undefined
  readonly decode = () =>
    new Promise<void>((resolve, reject) => {
      this.finish = resolve
      this.fail = reject
    })
  constructor() {
    images.push(this)
  }
}

interface ContextStub {
  drawImage: ReturnType<typeof vi.fn>
  getImageData: ReturnType<typeof vi.fn>
}

let images: FakeImage[] = []
let context: ContextStub

const root = () => document.documentElement
const cover = (index: number) =>
  root().style.getPropertyValue(PROPERTIES[index] ?? '')

/** Lets the pending decode and the effect's async work run to the end. */
async function decode(image: FakeImage | undefined) {
  await act(async () => {
    image?.finish()
    await flush()
  })
}

/** One macrotask: every promise the effect chained on the decode has settled by then. */
const flush = () => new Promise<void>((resolve) => setTimeout(resolve, 0))

const render = (url: string | null) =>
  renderHook(({ src }: { src: string | null }) => useArtworkAmbience(src), {
    initialProps: { src: url },
  })

beforeEach(() => {
  images = []
  context = {
    drawImage: vi.fn(),
    getImageData: vi.fn(() => ({ data: PIXELS })),
  }
  vi.stubGlobal('Image', FakeImage)
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
    context as unknown as CanvasRenderingContext2D,
  )
  vi.mocked(pickPalette).mockReturnValue(['red', 'blue', 'green'])
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  vi.mocked(pickPalette).mockReset()
  for (const property of PROPERTIES) root().style.removeProperty(property)
  delete root().dataset.ambient
})

describe('useArtworkAmbience', () => {
  it('tints every cover property with the artwork palette', async () => {
    render('https://cdn/cover.jpg')
    await decode(images[0])

    expect(images[0]?.src).toBe('https://cdn/cover.jpg')
    expect([cover(0), cover(1), cover(2)]).toEqual(['red', 'blue', 'green'])
    expect(root().dataset.ambient).toBe('artwork')
  })

  it('samples the artwork scaled to a 32px square from a readable canvas', async () => {
    render('https://cdn/cover.jpg')
    await decode(images[0])

    expect(HTMLCanvasElement.prototype.getContext).toHaveBeenCalledWith('2d', {
      willReadFrequently: true,
    })
    expect(context.drawImage).toHaveBeenCalledWith(images[0], 0, 0, 32, 32)
    expect(context.getImageData).toHaveBeenCalledWith(0, 0, 32, 32)
    expect(pickPalette).toHaveBeenCalledWith(PIXELS)
  })

  it('repeats the first colour where the palette is short', async () => {
    vi.mocked(pickPalette).mockReturnValue(['red', 'blue'])
    render('https://cdn/cover.jpg')
    await decode(images[0])

    expect([cover(0), cover(1), cover(2)]).toEqual(['red', 'blue', 'red'])
  })

  it('keeps the brand colours without artwork', async () => {
    render(null)
    await decode(images[0])

    expect(images).toHaveLength(0)
    expect(cover(0)).toBe('')
    expect(root().dataset.ambient).toBeUndefined()
  })

  it('keeps the brand colours when the artwork has no vivid colour', async () => {
    vi.mocked(pickPalette).mockReturnValue([])
    render('https://cdn/cover.jpg')
    await decode(images[0])

    expect(cover(0)).toBe('')
    expect(root().dataset.ambient).toBeUndefined()
  })

  it('keeps the brand colours when the canvas cannot be read', async () => {
    vi.mocked(HTMLCanvasElement.prototype.getContext).mockReturnValue(null)
    render('https://cdn/cover.jpg')
    await decode(images[0])

    expect(PROPERTIES.map((_, index) => cover(index))).toEqual(['', '', ''])
    expect(root().dataset.ambient).toBeUndefined()
  })

  it('keeps the brand colours when the artwork cannot be decoded', async () => {
    render('https://cdn/broken.jpg')
    await act(async () => {
      images[0]?.fail(new Error('decode failed'))
      await flush()
    })

    expect(cover(0)).toBe('')
    expect(root().dataset.ambient).toBeUndefined()
  })

  it('restores the brand colours on unmount', async () => {
    const { unmount } = render('https://cdn/cover.jpg')
    await decode(images[0])
    unmount()

    expect(PROPERTIES.map((_, index) => cover(index))).toEqual(['', '', ''])
    expect(root().dataset.ambient).toBeUndefined()
  })

  it('neither reads nor applies artwork that finishes decoding after unmount', async () => {
    const { unmount } = render('https://cdn/cover.jpg')
    unmount()
    await decode(images[0])

    expect(pickPalette).not.toHaveBeenCalled()
    expect(cover(0)).toBe('')
    expect(root().dataset.ambient).toBeUndefined()
  })

  it('samples the new artwork when the url changes', async () => {
    const { rerender } = render('https://cdn/first.jpg')
    await decode(images[0])
    vi.mocked(pickPalette).mockReturnValue(['teal', 'gold', 'pink'])
    rerender({ src: 'https://cdn/second.jpg' })
    await decode(images[1])

    expect(images[1]?.src).toBe('https://cdn/second.jpg')
    expect([cover(0), cover(1), cover(2)]).toEqual(['teal', 'gold', 'pink'])
  })
})
