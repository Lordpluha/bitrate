import { describe, expect, it } from '@jest/globals'
import { normaliseSteps } from './normalise-steps'
import type { PlanOutput } from './plan-output.schema'

type Step = PlanOutput['steps'][number]
const step = (over: Partial<Step>): Step => ({
  offsetDays: -7,
  kind: 'POST',
  channels: ['INSTAGRAM'],
  title: 'Share a hook',
  body: 'A 15-second hook.',
  ...over,
})

describe('normaliseSteps', () => {
  it('orders by date, numbers positions and derives phases', () => {
    const steps = [
      step({ offsetDays: 3 }),
      step({ offsetDays: -7 }),
      step({ kind: 'ACTION', offsetDays: 0, channels: [] }),
    ]
    const rows = normaliseSteps({ steps }, ['INSTAGRAM'], 5, false)
    expect(rows.map((r) => [r.position, r.offsetDays, r.phase])).toEqual([
      [5, -7, 'PRE'],
      [6, 0, 'LAUNCH'],
      [7, 3, 'POST'],
    ])
  })

  it('keeps only the channels the artist uses and drops posts left without one', () => {
    const steps = [
      step({ channels: ['INSTAGRAM', 'TIKTOK'] }),
      step({ channels: ['TIKTOK'], title: 'TikTok only' }),
    ]
    const rows = normaliseSteps({ steps }, ['INSTAGRAM'], 0, false)
    expect(rows).toHaveLength(1)
    expect(rows[0]?.channels).toEqual(['INSTAGRAM'])
  })

  it('keeps one follower message, on release day, and countdowns only before it', () => {
    const steps = [
      step({ kind: 'FOLLOWER_MESSAGE', offsetDays: 2, channels: [] }),
      step({ kind: 'FOLLOWER_MESSAGE', offsetDays: 0, channels: [] }),
      step({ kind: 'COUNTDOWN', offsetDays: 1, channels: [] }),
      step({ kind: 'COUNTDOWN', offsetDays: -14, channels: [] }),
    ]
    const rows = normaliseSteps({ steps }, ['INSTAGRAM'], 0, false)
    expect(rows.map((r) => [r.kind, r.offsetDays])).toEqual([
      ['COUNTDOWN', -14],
      ['FOLLOWER_MESSAGE', 0],
    ])
  })
  it('drops the follower message and countdowns once the release is out', () => {
    const steps = [
      step({ kind: 'FOLLOWER_MESSAGE', offsetDays: 0, channels: [] }),
      step({ kind: 'COUNTDOWN', offsetDays: -3, channels: [] }),
      step({ offsetDays: 203 }),
    ]
    const rows = normaliseSteps({ steps }, ['INSTAGRAM'], 0, true)
    expect(rows.map((r) => [r.kind, r.offsetDays, r.phase])).toEqual([['POST', 203, 'POST']])
  })

  it('drops a countdown on release day itself', () => {
    const steps = [step({ kind: 'COUNTDOWN', offsetDays: 0, channels: [] })]
    expect(normaliseSteps({ steps }, ['INSTAGRAM'], 0, false)).toEqual([])
  })

  it('stores no channels on steps that are not posts', () => {
    const steps = [
      step({ kind: 'ACTION', channels: ['INSTAGRAM'] }),
      step({ kind: 'COUNTDOWN', offsetDays: -3, channels: ['INSTAGRAM'] }),
    ]
    const rows = normaliseSteps({ steps }, ['INSTAGRAM'], 0, false)
    expect(rows.map((r) => [r.kind, r.channels])).toEqual([
      ['ACTION', []],
      ['COUNTDOWN', []],
    ])
  })

  it('trims the title and body', () => {
    const steps = [step({ title: '  Share a hook \n', body: '\tA 15-second hook.  ' })]
    const [row] = normaliseSteps({ steps }, ['INSTAGRAM'], 0, false)
    expect(row?.title).toBe('Share a hook')
    expect(row?.body).toBe('A 15-second hook.')
  })
})
