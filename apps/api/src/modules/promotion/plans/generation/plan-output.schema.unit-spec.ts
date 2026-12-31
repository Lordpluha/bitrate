import { describe, expect, it } from '@jest/globals'
import { type PlanOutput, planOutputSchema } from './plan-output.schema'

type Step = PlanOutput['steps'][number]
const step = (over: Partial<Step> = {}): Step => ({
  offsetDays: -7,
  kind: 'POST',
  channels: ['INSTAGRAM'],
  title: 'Share a hook',
  body: 'A 15-second hook.',
  ...over,
})
const accepts = (steps: Step[]) =>
  planOutputSchema({ from: -10, to: 28 }).safeParse({ steps }).success
const withOne = (over: Partial<Step>) => accepts([step(), step(), step(over)])

describe('planOutputSchema', () => {
  it('needs between 3 and 16 steps', () => {
    expect(accepts(Array.from({ length: 2 }, () => step()))).toBe(false)
    expect(accepts(Array.from({ length: 3 }, () => step()))).toBe(true)
    expect(accepts(Array.from({ length: 16 }, () => step()))).toBe(true)
    expect(accepts(Array.from({ length: 17 }, () => step()))).toBe(false)
  })

  it('accepts offsets across the whole window and nothing outside it', () => {
    expect(withOne({ offsetDays: -10 })).toBe(true)
    expect(withOne({ offsetDays: 0 })).toBe(true)
    expect(withOne({ offsetDays: 28 })).toBe(true)
    expect(withOne({ offsetDays: -11 })).toBe(false)
    expect(withOne({ offsetDays: 29 })).toBe(false)
  })

  it('takes titles of 3 to 120 characters', () => {
    expect(withOne({ title: 'abc' })).toBe(true)
    expect(withOne({ title: 'a'.repeat(120) })).toBe(true)
    expect(withOne({ title: 'ab' })).toBe(false)
    expect(withOne({ title: 'a'.repeat(121) })).toBe(false)
  })

  it('takes bodies of 1 to 600 characters', () => {
    expect(withOne({ body: 'a' })).toBe(true)
    expect(withOne({ body: 'a'.repeat(600) })).toBe(true)
    expect(withOne({ body: '' })).toBe(false)
    expect(withOne({ body: 'a'.repeat(601) })).toBe(false)
  })
})
