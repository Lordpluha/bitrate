import { DeleteObjectsCommand, HeadObjectCommand, ListObjectsV2Command } from '@aws-sdk/client-s3'
import { beforeEach, describe, expect, it, jest } from '@jest/globals'
import { S3Service } from './s3.service'
import { buildS3Config, FakeS3Client, S3_TEST_BUCKET } from './s3.service.fixtures'

jest.mock('@aws-sdk/client-s3', () => ({
  ...jest.requireActual<object>('@aws-sdk/client-s3'),
  S3Client:
    jest.requireActual<typeof import('./s3.service.fixtures')>('./s3.service.fixtures')
      .FakeS3Client,
}))

describe('S3Service lookups and prefix deletion', () => {
  let service: S3Service
  let client: FakeS3Client

  beforeEach(() => {
    FakeS3Client.instances.length = 0
    service = new S3Service(buildS3Config())
    client = FakeS3Client.latest()
  })

  describe('deletePrefix', () => {
    it('deletes every listed page, following continuation tokens', async () => {
      client.send
        .mockResolvedValueOnce({
          Contents: [{ Key: 'tracks/t1/a' }, { Key: 'tracks/t1/b' }],
          IsTruncated: true,
          NextContinuationToken: 'page-2',
        })
        .mockResolvedValueOnce({})
        .mockResolvedValueOnce({ Contents: [{ Key: 'tracks/t1/c' }], IsTruncated: false })
        .mockResolvedValueOnce({})

      await service.deletePrefix('tracks/t1/')

      const commands = client.send.mock.calls.map(([command]) => command)
      expect(commands).toHaveLength(4)
      expect(commands[0]).toBeInstanceOf(ListObjectsV2Command)
      expect(commands[0]).toMatchObject({
        input: { Bucket: S3_TEST_BUCKET, Prefix: 'tracks/t1/', ContinuationToken: undefined },
      })
      expect(commands[1]).toBeInstanceOf(DeleteObjectsCommand)
      expect(commands[1]).toMatchObject({
        input: {
          Bucket: S3_TEST_BUCKET,
          Delete: { Objects: [{ Key: 'tracks/t1/a' }, { Key: 'tracks/t1/b' }], Quiet: true },
        },
      })
      expect(commands[2]).toMatchObject({
        input: { Bucket: S3_TEST_BUCKET, Prefix: 'tracks/t1/', ContinuationToken: 'page-2' },
      })
      expect(commands[3]).toMatchObject({
        input: { Delete: { Objects: [{ Key: 'tracks/t1/c' }], Quiet: true } },
      })
    })

    it('sends no delete when the listing has no contents', async () => {
      client.send.mockResolvedValueOnce({ IsTruncated: false })

      await service.deletePrefix('tracks/none/')

      expect(client.send).toHaveBeenCalledTimes(1)
    })

    it('sends no delete for an empty contents list', async () => {
      client.send.mockResolvedValueOnce({ Contents: [], IsTruncated: false })

      await service.deletePrefix('tracks/none/')

      expect(client.send).toHaveBeenCalledTimes(1)
    })
  })

  describe('exists', () => {
    it('returns true when the object can be headed', async () => {
      client.send.mockResolvedValue({})

      await expect(service.exists('covers/c.png')).resolves.toBe(true)
      const [command] = client.send.mock.calls[0] ?? []
      expect(command).toBeInstanceOf(HeadObjectCommand)
      expect(command).toMatchObject({ input: { Bucket: S3_TEST_BUCKET, Key: 'covers/c.png' } })
    })

    it.each([
      ['a NotFound error', Object.assign(new Error('missing'), { name: 'NotFound' })],
      ['a NoSuchKey error', Object.assign(new Error('missing'), { name: 'NoSuchKey' })],
      ['a 404 status', Object.assign(new Error('missing'), { $metadata: { httpStatusCode: 404 } })],
    ])('returns false for %s', async (_label, error) => {
      client.send.mockRejectedValue(error)

      await expect(service.exists('covers/c.png')).resolves.toBe(false)
    })

    it.each([
      [
        'an authorization failure',
        Object.assign(new Error('denied'), {
          name: 'AccessDenied',
          $metadata: { httpStatusCode: 403 },
        }),
      ],
      ['an error without metadata', Object.assign(new Error('reset'), { name: 'ECONNRESET' })],
    ])('rethrows %s', async (_label, error) => {
      client.send.mockRejectedValue(error)

      await expect(service.exists('covers/c.png')).rejects.toBe(error)
    })

    it('rethrows a null rejection unchanged', async () => {
      client.send.mockRejectedValue(null)

      await expect(service.exists('covers/c.png')).rejects.toBeNull()
    })

    it('rethrows a non-object rejection even when its name looks like NotFound', async () => {
      function NotFound(): void {
        // A thrown function: truthy, named NotFound, but not an SDK error object.
      }
      client.send.mockRejectedValue(NotFound)

      await expect(service.exists('covers/c.png')).rejects.toBe(NotFound)
    })
  })
})
