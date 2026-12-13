import { describe, expect, it, type jest } from '@jest/globals'
import { parseFile } from 'music-metadata'
import { readEmbeddedGenres } from './release-master-tags'

/** `music-metadata` is mapped to `test/__mocks__/music-metadata.ts`. */
const parse = parseFile as unknown as jest.Mock<(...args: unknown[]) => Promise<unknown>>
const format = { duration: 100, bitrate: 128000 }

describe('readEmbeddedGenres', () => {
  it('reads tags without scanning the whole file or decoding covers', async () => {
    parse.mockResolvedValueOnce({ format, common: { genres: ['Electronic; House', 'house'] } })
    await expect(readEmbeddedGenres('/tmp/master.flac')).resolves.toEqual(['Electronic', 'House'])
    expect(parse).toHaveBeenLastCalledWith('/tmp/master.flac', {
      duration: false,
      skipCovers: true,
    })
  })

  it('treats an untagged file as having no genres', async () => {
    parse.mockResolvedValueOnce({ format, common: {} })
    await expect(readEmbeddedGenres('/tmp/master.wav')).resolves.toEqual([])
  })

  it('never fails the upload when the tags cannot be parsed', async () => {
    parse.mockRejectedValueOnce(new Error('corrupt ID3 frame'))
    await expect(readEmbeddedGenres('/tmp/master.mp3')).resolves.toEqual([])
  })
})
