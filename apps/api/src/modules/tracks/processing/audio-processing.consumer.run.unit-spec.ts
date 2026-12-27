import { readdir, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals'
import { untypedSpy } from '@test/mocks'
import { getJobScratchBase, removeStaleScratchDirs } from '../shared/audio-scratch'
import {
  buildConsumerHarness,
  type ConsumerHarness,
} from './__tests__/fixtures/audio-processing.consumer.harness'
import { buildJob, jobData } from './__tests__/fixtures/audio-processing.fixtures'
import { type RunConversionPhasesInput, runConversionPhases } from './audio-processing.phases'

jest.mock('./audio-processing.phases', () => ({ runConversionPhases: jest.fn() }))
jest.mock('../shared/audio-master', () => ({
  downloadObjectToFile: jest.fn().mockResolvedValue(undefined as never),
}))
jest.mock('../shared/audio-scratch', () => ({
  ...(jest.requireActual('../shared/audio-scratch') as object),
  removeStaleScratchDirs: jest.fn().mockResolvedValue(undefined as never),
  createJobScratchDir: jest
    .fn()
    .mockImplementation((base: unknown, prefix: unknown) =>
      Promise.resolve(`${String(base)}/${String(prefix)}x1y2z3`),
    ),
}))
jest.mock('node:fs/promises', () => ({
  readdir: jest.fn(),
  rm: jest.fn(),
}))

const phasesMock = runConversionPhases as jest.MockedFunction<typeof runConversionPhases>
const readdirMock = readdir as unknown as jest.MockedFunction<() => Promise<string[]>>
const rmMock = rm as jest.MockedFunction<typeof rm>
const removeStaleMock = removeStaleScratchDirs as jest.MockedFunction<typeof removeStaleScratchDirs>

describe('AudioProcessingConsumer.process', () => {
  let h: ConsumerHarness

  beforeEach(() => {
    jest.clearAllMocks()
    h = buildConsumerHarness()
    readdirMock.mockResolvedValue([])
    rmMock.mockResolvedValue(undefined)
    phasesMock.mockResolvedValue('PUBLISHED')
  })

  it('ignores jobs of another name without dead-lettering them', async () => {
    await h.consumer.process(buildJob('other-job', {}))

    expect(h.deadLetterQueue.add).not.toHaveBeenCalled()
    expect(h.prisma.track.updateMany).not.toHaveBeenCalled()
  })

  it('claims the job by resetting the processing state and counting the attempt', async () => {
    await h.consumer.process(buildJob('convert-audio', jobData))

    expect(h.prisma.track.updateMany).toHaveBeenCalledWith({
      where: { id: 'track-1', audioUrl: 'track.mp3' },
      data: {
        processingStatus: 'PROCESSING',
        processingError: null,
        processingAttempts: { increment: 1 },
        processingStartedAt: expect.any(Date),
        processingFinishedAt: null,
      },
    })
  })

  it('checks staleness against this job source only', async () => {
    const seen: boolean[] = []
    phasesMock.mockImplementation(async (_ctx, input: RunConversionPhasesInput) => {
      seen.push(await input.isStillCurrent(input.job))
      seen.push(await input.isStillCurrent(input.job))
      return 'PUBLISHED'
    })
    h.prisma.track.count.mockResolvedValueOnce(1).mockResolvedValueOnce(0)

    await h.consumer.process(buildJob('convert-audio', jobData))

    expect(seen).toEqual([true, false])
    expect(h.prisma.track.count).toHaveBeenCalledWith({
      where: { id: 'track-1', audioUrl: 'track.mp3' },
    })
  })

  it('neither succeeds nor announces a generation the phases superseded', async () => {
    phasesMock.mockResolvedValue('SUPERSEDED')

    await h.consumer.process(buildJob('convert-audio', jobData))

    expect(h.recorder.succeed).not.toHaveBeenCalled()
    expect(h.notifications.trackPublished).not.toHaveBeenCalled()
  })

  it('reports a release track as settled instead of announcing it', async () => {
    h.prisma.releaseTrack.findFirst.mockResolvedValue({ releaseId: 'release-1' } as never)

    await h.consumer.process(buildJob('convert-audio', jobData))

    expect(h.prisma.releaseTrack.findFirst).toHaveBeenCalledWith({
      where: { trackId: 'track-1' },
      select: { releaseId: true },
    })
    expect(h.releasePublishing.add).toHaveBeenCalledWith(
      'track-settled',
      { trackId: 'track-1' },
      expect.objectContaining({
        attempts: 5,
        jobId: expect.stringMatching(/^track-settled-track-1-\d+$/),
      }),
    )
    expect(h.notifications.trackPublished).not.toHaveBeenCalled()
  })

  it('announces a standalone upload without touching the release queue', async () => {
    await h.consumer.process(buildJob('convert-audio', jobData))

    expect(h.releasePublishing.add).not.toHaveBeenCalled()
    expect(untypedSpy(h.notifications.trackPublished)).toHaveBeenCalledWith(h.prisma, {
      trackId: 'track-1',
    })
  })
})

describe('AudioProcessingConsumer orphaned scratch cleanup', () => {
  let h: ConsumerHarness
  const base = getJobScratchBase()

  beforeEach(() => {
    jest.clearAllMocks()
    h = buildConsumerHarness()
    rmMock.mockResolvedValue(undefined)
    phasesMock.mockResolvedValue('PUBLISHED')
  })

  it('removes only earlier attempt directories of this job, recursively', async () => {
    readdirMock.mockResolvedValue(['track-1-job-1-1-abc', 'track-1-job-10-1-abc', 'other'])

    await h.consumer.process(buildJob('convert-audio', jobData))

    expect(rmMock).toHaveBeenCalledWith(join(base, 'track-1-job-1-1-abc'), {
      recursive: true,
      force: true,
    })
    const removed = rmMock.mock.calls.map(([path]) => String(path))
    expect(removed).not.toContain(join(base, 'track-1-job-10-1-abc'))
    expect(removed).not.toContain(join(base, 'other'))
  })

  it('carries on when the scratch base does not exist yet', async () => {
    readdirMock.mockRejectedValue(Object.assign(new Error('missing'), { code: 'ENOENT' }))

    await h.consumer.process(buildJob('convert-audio', jobData))

    expect(h.recorder.start).toHaveBeenCalled()
  })

  it('fails the job on any other filesystem error', async () => {
    readdirMock.mockRejectedValue(Object.assign(new Error('denied'), { code: 'EACCES' }))

    await expect(h.consumer.process(buildJob('convert-audio', jobData))).rejects.toThrow('denied')
    expect(h.recorder.start).not.toHaveBeenCalled()
  })

  it('does not treat a non-Error value with an ENOENT code as a missing directory', async () => {
    const thrown = { code: 'ENOENT' }
    readdirMock.mockRejectedValue(thrown)

    await expect(h.consumer.process(buildJob('convert-audio', jobData))).rejects.toBe(thrown)
  })
})

describe('AudioProcessingConsumer.onModuleInit', () => {
  const previous = process.env.AUDIO_PROCESSING_WORKER_ENABLED

  afterEach(() => {
    if (previous === undefined) delete process.env.AUDIO_PROCESSING_WORKER_ENABLED
    else process.env.AUDIO_PROCESSING_WORKER_ENABLED = previous
  })

  it('leaves scratch space alone when this process does not consume jobs', async () => {
    jest.clearAllMocks()
    process.env.AUDIO_PROCESSING_WORKER_ENABLED = 'false'

    await buildConsumerHarness().consumer.onModuleInit()

    expect(removeStaleMock).not.toHaveBeenCalled()
  })
})
