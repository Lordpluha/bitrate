import type { ConvertAudioJob } from '@infra/queues/audio-processing.queue'
import { beforeEach, describe, expect, it, jest } from '@jest/globals'
import { makeProcessingAttemptRecorderMock, prismaMock } from '@test/mocks'
import type { Job } from 'bullmq'
import { buildJob, jobData } from './__tests__/fixtures/audio-processing.fixtures'
import { uploadArtifacts } from './audio-artifact-storage'
import { generateCmaf } from './audio-encoding'
import { type ConversionStepContext, runConversionPhases } from './audio-processing.phases'
import { publishTrackFiles } from './audio-track-publication'

jest.mock('./audio-encoding', () => ({ generateCmaf: jest.fn() }))
jest.mock('./audio-artifact-storage', () => ({ uploadArtifacts: jest.fn() }))
jest.mock('./audio-track-publication', () => ({ publishTrackFiles: jest.fn() }))

const generateMock = generateCmaf as jest.MockedFunction<typeof generateCmaf>
const uploadMock = uploadArtifacts as jest.MockedFunction<typeof uploadArtifacts>
const publishMock = publishTrackFiles as jest.MockedFunction<typeof publishTrackFiles>

describe('runConversionPhases', () => {
  const recorder = makeProcessingAttemptRecorderMock()
  const storage = { upload: jest.fn(), deletePrefix: jest.fn() }

  beforeEach(() => {
    jest.clearAllMocks()
    generateMock.mockResolvedValue({
      timescale: 48_000,
      durationTicks: 1,
      renditions: [],
      contentKey: null,
    })
  })

  it('abandons a generation superseded during encoding before uploading anything', async () => {
    const ctx: ConversionStepContext = { step: 'PREPARE_TEMP' }
    const job = buildJob('convert-audio', jobData) as Job<ConvertAudioJob>

    const outcome = await runConversionPhases(ctx, {
      job,
      inputPath: '/tmp/source.mp3',
      temporaryRoot: '/tmp/scratch',
      storage: storage as never,
      prisma: prismaMock,
      recorder,
      trackId: 'track-1',
      sourceFileName: 'track.mp3',
      jobId: 'job-1',
      attempt: 2,
      isStillCurrent: async () => false,
    })

    expect(outcome).toBe('SUPERSEDED')
    expect(recorder.supersede).toHaveBeenCalledWith({
      trackId: 'track-1',
      jobId: 'job-1',
      attempt: 2,
      step: 'CMAF_ENCODE',
    })
    expect(uploadMock).not.toHaveBeenCalled()
    expect(publishMock).not.toHaveBeenCalled()
  })
})
