import type { CacheService } from '@infra/cache/cache.service'
import { jest } from '@jest/globals'

/** A cache that always misses, so `wrap` runs the loader and its arguments stay visible. */
export const makeArtistsCacheMock = () =>
  ({
    invalidate: jest.fn(async () => undefined),
    wrap: jest.fn((_ns: string, _key: string, _ttl: number, load: () => unknown) => load()),
  }) as unknown as jest.Mocked<CacheService>
