import { act } from '@testing-library/react'
import { vi } from 'vitest'

export type Pixel = [number, number, number]

/** Records every image the hook creates so a test can fire its load events. */
export class FakeImage {
  static created: FakeImage[] = []
  crossOrigin: string | null = null
  onload: (() => void) | null = null
  onerror: (() => void) | null = null
  src = ''

  constructor() {
    FakeImage.created.push(this)
  }
}

export type FakeContext = {
  drawImage: ReturnType<typeof vi.fn>
  getImageData: ReturnType<typeof vi.fn>
}

/** Repeats each pixel `count` times into RGBA canvas data. */
export function pixels(...groups: Array<[Pixel, number]>): Uint8ClampedArray {
  const bytes: number[] = []
  for (const [[r, g, b], count] of groups) {
    for (let i = 0; i < count; i++) bytes.push(r, g, b, 255)
  }
  return new Uint8ClampedArray(bytes)
}

export function installImage(): void {
  FakeImage.created = []
  vi.stubGlobal('Image', FakeImage)
}

/** Makes every canvas return `data` from getImageData, or no 2D context at all. */
export function installCanvas(data: Uint8ClampedArray | null): FakeContext {
  const ctx: FakeContext = {
    drawImage: vi.fn(),
    getImageData: vi.fn(() => ({ data })),
  }
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(() =>
    data === null ? null : (ctx as unknown as CanvasRenderingContext2D),
  )
  return ctx
}

export function resetFakes(): void {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  FakeImage.created = []
}

export function image(index: number): FakeImage {
  const img = FakeImage.created[index]
  if (!img) throw new Error(`image ${index} was not created`)
  return img
}

const flush = () => new Promise<void>((resolve) => setTimeout(resolve, 0))

export async function load(img: FakeImage): Promise<void> {
  await act(async () => {
    img.onload?.()
    await flush()
  })
}

export async function fail(img: FakeImage): Promise<void> {
  await act(async () => {
    img.onerror?.()
    await flush()
  })
}
