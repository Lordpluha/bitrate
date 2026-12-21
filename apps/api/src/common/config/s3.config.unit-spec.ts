import { afterEach, describe, expect, it } from '@jest/globals'
import { s3Config } from './s3.config'

const S3_KEYS = [
  'S3_ENDPOINT',
  'S3_REGION',
  'S3_BUCKET',
  'S3_ACCESS_KEY',
  'S3_SECRET_KEY',
  'S3_PUBLIC_URL',
  'S3_FORCE_PATH_STYLE',
  'S3_SOCKET_TIMEOUT_MS',
]

describe('s3Config', () => {
  const originalEnv = { ...process.env }

  afterEach(() => {
    process.env = { ...originalEnv }
  })

  it('reads the bucket connection from the environment', () => {
    process.env.S3_ENDPOINT = 'https://s3.example.test'
    process.env.S3_REGION = 'eu-central-1'
    process.env.S3_BUCKET = 'media'
    process.env.S3_ACCESS_KEY = 'test-access'
    process.env.S3_SECRET_KEY = 'test-secret'
    process.env.S3_PUBLIC_URL = 'https://cdn.example.test'
    process.env.S3_FORCE_PATH_STYLE = 'true'
    process.env.S3_SOCKET_TIMEOUT_MS = '30000'

    expect(s3Config()).toEqual({
      endpoint: 'https://s3.example.test',
      region: 'eu-central-1',
      bucket: 'media',
      accessKey: 'test-access',
      secretKey: 'test-secret',
      publicUrl: 'https://cdn.example.test',
      forcePathStyle: true,
      socketTimeoutMs: 30_000,
    })
  })

  it('defaults to us-east-1, virtual-hosted style and no socket timeout', () => {
    for (const key of S3_KEYS) delete process.env[key]

    expect(s3Config()).toMatchObject({
      region: 'us-east-1',
      forcePathStyle: false,
      socketTimeoutMs: 0,
    })
  })

  it('uses path style only for the exact value "true"', () => {
    process.env.S3_FORCE_PATH_STYLE = 'false'

    expect(s3Config().forcePathStyle).toBe(false)
  })

  it('disables the socket timeout for a non-numeric value', () => {
    process.env.S3_SOCKET_TIMEOUT_MS = 'soon'

    expect(s3Config().socketTimeoutMs).toBe(0)
  })
})
