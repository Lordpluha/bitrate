import { mkdtemp, readdir, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals'
import { DownloadResourcesService } from './download-resources.service'

/** The NCS song shape, taken from the service so the spec needs no built `@bitrate/ncs-parser`. */
type Song = Parameters<DownloadResourcesService['downloadTrackResources']>[0]

const REGULAR = 'https://cdn.example/regular.mp3'
const PREVIEW = 'https://cdn.example/preview.mp3'
const INSTRUMENTAL = 'https://cdn.example/instrumental.mp3'
const BODIES: Record<string, Buffer> = {
  [REGULAR]: Buffer.from('regular-audio'),
  [PREVIEW]: Buffer.from('preview'),
  [INSTRUMENTAL]: Buffer.from('instrumental-audio-bytes'),
}

const song = (download: { regular?: string; instrumental?: string }, previewUrl?: string): Song =>
  ({ id: '7', name: 'Tune', coverUrl: undefined, previewUrl, download }) as unknown as Song

describe('DownloadResourcesService audio variants', () => {
  let dir: string
  let failing: Set<string>
  let fetchMock: jest.SpiedFunction<typeof fetch>

  beforeEach(async () => {
    dir = await mkdtemp(join(tmpdir(), 'seed-audio-test-'))
    failing = new Set()
    fetchMock = jest.spyOn(globalThis, 'fetch').mockImplementation(((url: unknown) => {
      const key = String(url)
      const body = BODIES[key] ?? Buffer.from('unexpected')
      return Promise.resolve({
        ok: !failing.has(key) && key in BODIES,
        status: failing.has(key) ? 500 : 200,
        arrayBuffer: async () => body,
      } as unknown as Response)
    }) as typeof fetch)
  })

  afterEach(async () => {
    fetchMock.mockRestore()
    await rm(dir, { recursive: true, force: true })
  })

  const run = (input: Song) => new DownloadResourcesService(dir).downloadTrackResources(input)

  it('keeps the regular version and never downloads the preview when regular succeeds', async () => {
    const result = await run(song({ regular: REGULAR }, PREVIEW))

    expect(result.audioFilePath).toBe(join(dir, 'tune_7.mp3'))
    expect(result.audioSize).toBe(BODIES[REGULAR]?.length)
    expect(fetchMock.mock.calls.map(([url]) => String(url))).toEqual([REGULAR])
  })

  it('falls back to the preview when there is no regular version', async () => {
    const result = await run(song({}, PREVIEW))

    expect(result.audioFilePath).toBe(join(dir, 'tune_7_preview.mp3'))
    expect(result.audioSize).toBe(BODIES[PREVIEW]?.length)
  })

  it('falls back to the preview when the regular download fails', async () => {
    failing.add(REGULAR)

    const result = await run(song({ regular: REGULAR }, PREVIEW))

    expect(result.audioFilePath).toBe(join(dir, 'tune_7_preview.mp3'))
    expect(await readdir(dir)).toEqual(['tune_7_preview.mp3'])
  })

  it('reports no audio when both regular and preview downloads fail', async () => {
    failing.add(REGULAR)
    failing.add(PREVIEW)

    const result = await run(song({ regular: REGULAR }, PREVIEW))

    expect(result.audioFilePath).toBeNull()
    expect(result.audioSize).toBeUndefined()
    expect(await readdir(dir)).toEqual([])
  })

  it('reports no audio and requests nothing when the song has no audio links', async () => {
    const result = await run(song({}))

    expect(result).toEqual({
      audioFilePath: null,
      coverBuffer: null,
      instrumentalFilePath: null,
      audioSize: undefined,
      instrumentalSize: undefined,
    })
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('saves the instrumental version alongside the regular one', async () => {
    const result = await run(song({ regular: REGULAR, instrumental: INSTRUMENTAL }))

    expect(result.instrumentalFilePath).toBe(join(dir, 'tune_7_instrumental.mp3'))
    expect(result.instrumentalSize).toBe(BODIES[INSTRUMENTAL]?.length)
    expect(result.audioFilePath).toBe(join(dir, 'tune_7.mp3'))
  })

  it('reports no instrumental version when its download fails', async () => {
    failing.add(INSTRUMENTAL)

    const result = await run(song({ regular: REGULAR, instrumental: INSTRUMENTAL }))

    expect(result.instrumentalFilePath).toBeNull()
    expect(result.instrumentalSize).toBeUndefined()
    expect(result.audioFilePath).toBe(join(dir, 'tune_7.mp3'))
  })
})
