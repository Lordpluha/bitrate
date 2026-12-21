import { jest } from '@jest/globals'
import type { ConfigService } from '@nestjs/config'

/** A command as the fake client receives it: the SDK command instance with its input. */
export interface SentS3Command {
  readonly input: object
}

/** Stand-in for `S3Client` that records its constructor options and every sent command. */
export class FakeS3Client {
  static readonly instances: FakeS3Client[] = []
  readonly send = jest.fn<(command: SentS3Command) => Promise<unknown>>()

  constructor(readonly options: object) {
    FakeS3Client.instances.push(this)
  }

  /** The client created by the most recently constructed service. */
  static latest(): FakeS3Client {
    const client = FakeS3Client.instances.at(-1)
    if (!client) throw new Error('No S3 client was constructed')
    return client
  }
}

export const S3_TEST_BUCKET = 'bitrate-audio'

/** Builds the config a `S3Service` reads, with an optional socket timeout. */
export function buildS3Config(socketTimeoutMs = 0): ConfigService<never> {
  const values: Record<string, unknown> = {
    s3: {
      endpoint: 'http://storage.internal:8333',
      region: 'eu-central-1',
      bucket: S3_TEST_BUCKET,
      accessKey: 'access-key',
      secretKey: 'secret-key',
      forcePathStyle: true,
      socketTimeoutMs,
    },
    JWT_SECRET: 'unit-test-secret-value',
    API_BASE_URL: 'https://api.bitrate.test',
  }
  return {
    getOrThrow: (key: string) => values[key],
    get: (key: string) => values[key],
  } as unknown as ConfigService<never>
}
