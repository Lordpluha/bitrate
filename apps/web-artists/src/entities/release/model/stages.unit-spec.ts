import { describe, expect, it } from 'vitest'
import {
  currentStage,
  releasePipeline,
  releaseStageLabels,
  releaseStages,
  stageProgress,
  stageProgressLabels,
} from './stages'

describe('release stages', () => {
  it.each([
    ['DRAFT', 'draft'],
    ['SUBMITTED', 'review'],
    ['REJECTED', 'review'],
    ['READY', 'launch'],
    ['PUBLISHING', 'launch'],
    ['PUBLISH_FAILED', 'launch'],
    ['RELEASED', 'launch'],
  ] as const)('opens a %s release on its %s stage', (status, stage) => {
    expect(currentStage(status)).toBe(stage)
  })

  it('marks only the draft as in progress before submission', () => {
    expect(stageProgress('DRAFT')).toEqual({
      draft: 'current',
      review: 'upcoming',
      deliver: 'upcoming',
      launch: 'upcoming',
      promotion: 'optional',
    })
  })

  it('keeps review in progress while Bitrate asks for changes', () => {
    expect(stageProgress('REJECTED')).toMatchObject({
      draft: 'complete',
      review: 'current',
      deliver: 'upcoming',
    })
  })

  it('opens publishing on Launch and keeps delivery optional once approved', () => {
    expect(stageProgress('READY')).toEqual({
      draft: 'complete',
      review: 'complete',
      deliver: 'optional',
      launch: 'current',
      promotion: 'optional',
    })
  })

  it('completes every stage before launch once released', () => {
    expect(stageProgress('RELEASED')).toEqual({
      draft: 'complete',
      review: 'complete',
      deliver: 'complete',
      launch: 'current',
      promotion: 'optional',
    })
  })

  it.each(['DRAFT', 'SUBMITTED', 'READY', 'RELEASED'] as const)(
    'keeps promotion optional for a %s release',
    (status) => {
      expect(stageProgress(status).promotion).toBe('optional')
    },
  )

  it('counts only the required stages in the pipeline', () => {
    expect(releasePipeline).toEqual(['draft', 'review', 'deliver', 'launch'])
    expect(releaseStages.at(-1)).toBe('promotion')
  })

  it('labels every stage of the workspace', () => {
    expect(Object.keys(releaseStageLabels).sort()).toEqual(
      [...releaseStages].sort(),
    )
  })

  it('labels every progress a stage can show', () => {
    expect(Object.keys(stageProgressLabels).sort()).toEqual(
      ['complete', 'current', 'optional', 'upcoming'].sort(),
    )
  })
})
