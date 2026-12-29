import { Readable } from 'node:stream'
import {
  DeleteObjectCommand,
  GetObjectCommand,
  HeadBucketCommand,
  HeadObjectCommand,
  PutObjectCommand,
} from '@aws-sdk/client-s3'
import { beforeEach, describe, expect, it, jest } from '@jest/globals'
import { S3Service } from './s3.service'
import { buildS3Config, FakeS3Client, S3_TEST_BUCKET } from './s3.service.fixtures'

jest.mock('@aws-sdk/client-s3', () => ({
  ...jest.requireActual<object>('@aws-sdk/client-s3'),
  S3Client:
    jest.requireActual<typeof import('./s3.service.fixtures')>('./s3.service.fixtures')
      .FakeS3Client,
}))

function sentCommand(client: FakeS3Client, index = 0): object {
  const call = client.send.mock.calls[index]
  if (!call) throw new Error(`No command #${index} was sent`)
  return call[0]
}

describe('S3Service client', () => {
  beforeEach(() => {
    FakeS3Client.instances.length = 0
  })

  describe('construction', () => {
    it('passes endpoint, region, credentials and path style to the client', () => {
      new S3Service(buildS3Config())

      expect(FakeS3Client.latest().options).toMatchObject({
        endpoint: 'http://storage.internal:8333',
        region: 'eu-central-1',
        credentials: { accessKeyId: 'access-key', secretAccessKey: 'secret-key' },
        forcePathStyle: true,
      })
    })

    it('bounds only the connection time when no socket timeout is configured', () => {
      new S3Service(buildS3Config(0))

      expect(FakeS3Client.latest().options).toMatchObject({
        requestHandler: { connectionTimeout: 10_000 },
      })
      expect(FakeS3Client.latest().options).not.toHaveProperty('requestHandler.socketTimeout')
    })

    it('adds a positive socket timeout to the request handler', () => {
      new S3Service(buildS3Config(30_000))

      expect(FakeS3Client.latest().options).toMatchObject({
        requestHandler: { connectionTimeout: 10_000, socketTimeout: 30_000 },
      })
    })
  })

  describe('operations', () => {
    let service: S3Service
    let client: FakeS3Client

    beforeEach(() => {
      service = new S3Service(buildS3Config())
      client = FakeS3Client.latest()
    })

    it('healthCheck heads the configured bucket and reports success', async () => {
      client.send.mockResolvedValue({})

      await expect(service.healthCheck()).resolves.toBe(true)
      const command = sentCommand(client)
      expect(command).toBeInstanceOf(HeadBucketCommand)
      expect(command).toMatchObject({ input: { Bucket: S3_TEST_BUCKET } })
    })

    it('healthCheck propagates an unreachable bucket', async () => {
      const failure = new Error('bucket unreachable')
      client.send.mockRejectedValue(failure)

      await expect(service.healthCheck()).rejects.toBe(failure)
    })

    it('upload puts the body under the key and returns the key', async () => {
      client.send.mockResolvedValue({})
      const body = Buffer.from('audio')

      await expect(service.upload('tracks/t1/a.opus', body, 'audio/opus')).resolves.toBe(
        'tracks/t1/a.opus',
      )
      const command = sentCommand(client)
      expect(command).toBeInstanceOf(PutObjectCommand)
      expect(command).toMatchObject({
        input: {
          Bucket: S3_TEST_BUCKET,
          Key: 'tracks/t1/a.opus',
          Body: body,
          ContentType: 'audio/opus',
        },
      })
    })

    it('getObjectStream requests the range and maps the response', async () => {
      const stream = Readable.from(['chunk'])
      client.send.mockResolvedValue({
        Body: stream,
        ContentLength: 5,
        ContentType: 'audio/mp4',
        ContentRange: 'bytes 0-4/100',
      })

      await expect(service.getObjectStream('tracks/t1/a.m4a', 'bytes=0-4')).resolves.toEqual({
        stream,
        contentLength: 5,
        contentType: 'audio/mp4',
        contentRange: 'bytes 0-4/100',
      })
      const command = sentCommand(client)
      expect(command).toBeInstanceOf(GetObjectCommand)
      expect(command).toMatchObject({
        input: { Bucket: S3_TEST_BUCKET, Key: 'tracks/t1/a.m4a', Range: 'bytes=0-4' },
      })
    })

    it('getObjectMeta heads the key and maps length and type', async () => {
      client.send.mockResolvedValue({ ContentLength: 42, ContentType: 'image/png' })

      await expect(service.getObjectMeta('covers/c.png')).resolves.toEqual({
        contentLength: 42,
        contentType: 'image/png',
      })
      const command = sentCommand(client)
      expect(command).toBeInstanceOf(HeadObjectCommand)
      expect(command).toMatchObject({ input: { Bucket: S3_TEST_BUCKET, Key: 'covers/c.png' } })
    })

    it('deleteObject deletes the key from the bucket', async () => {
      client.send.mockResolvedValue({})

      await expect(service.deleteObject('covers/c.png')).resolves.toBeUndefined()
      const command = sentCommand(client)
      expect(command).toBeInstanceOf(DeleteObjectCommand)
      expect(command).toMatchObject({ input: { Bucket: S3_TEST_BUCKET, Key: 'covers/c.png' } })
    })
  })
})
