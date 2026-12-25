import { describe, expect, it } from '@jest/globals'
import { PLAN_WINDOW_DAYS } from './plan-output.schema'
import { PLAN_SYSTEM_PROMPT } from './plan-system-prompt'

describe('PLAN_SYSTEM_PROMPT', () => {
  it('states the plan window from before to after the release, one rule per line', () => {
    expect(PLAN_SYSTEM_PROMPT).toContain(`from -${PLAN_WINDOW_DAYS} to ${PLAN_WINDOW_DAYS} days`)
    expect(PLAN_SYSTEM_PROMPT.split('\n').length).toBeGreaterThan(1)
  })
})
