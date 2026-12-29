import { describe, expect, it } from '@jest/globals'
import { processingLogSuffix } from './log-context'

describe('processingLogSuffix', () => {
  it('serialises every correlation key that is present', () => {
    const suffix = processingLogSuffix({
      trackId: 'track-1',
      jobId: 'job-1',
      attempt: 2,
      step: 'encode',
      errorCode: 'TIMEOUT',
    })

    expect(JSON.parse(suffix)).toEqual({
      trackId: 'track-1',
      jobId: 'job-1',
      attempt: 2,
      step: 'encode',
      errorCode: 'TIMEOUT',
    })
  })

  it('writes null for every key that is absent, so the keys are always the same', () => {
    expect(JSON.parse(processingLogSuffix({}))).toEqual({
      trackId: null,
      jobId: null,
      attempt: null,
      step: null,
      errorCode: null,
    })
  })

  it('keeps a zero attempt instead of nulling it', () => {
    expect(JSON.parse(processingLogSuffix({ attempt: 0 })).attempt).toBe(0)
  })
})
