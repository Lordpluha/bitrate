import { vi } from 'vitest'
import type { StreamLoaderInput } from '../../cmaf'

/**
 * A stand-in for the CMAF `StreamLoader`, for the `SlotPlayer` specs that take the MSE path:
 * it records how the player built and drove it, and lets the test resolve or fail `start()`.
 */
export class FakeLoader {
  static instances: FakeLoader[] = []
  /** What `start()` returns for loaders created from now on. */
  static nextStart: () => Promise<void> = async () => undefined

  readonly input: StreamLoaderInput
  readonly start = vi.fn(() => FakeLoader.nextStart())
  readonly destroy = vi.fn()
  readonly setBitrate = vi.fn()
  readonly setAutoBitrate = vi.fn()
  readonly promoteToActive = vi.fn()
  /** The opening rendition; the lowest of the ladder unless a test sets another. */
  bitrate: number

  constructor(input: StreamLoaderInput) {
    this.input = input
    this.bitrate = Math.min(...input.manifest.renditions.map((rendition) => rendition.bitrate))
    FakeLoader.instances.push(this)
  }

  static reset(): void {
    FakeLoader.instances = []
    FakeLoader.nextStart = async () => undefined
  }

  /** The loader created most recently; throws when the player created none. */
  static last(): FakeLoader {
    const loader = FakeLoader.instances.at(-1)
    if (!loader) throw new Error('No StreamLoader was created')
    return loader
  }
}
