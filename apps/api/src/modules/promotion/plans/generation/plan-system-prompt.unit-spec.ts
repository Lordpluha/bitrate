import { describe, expect, it } from '@jest/globals'
import { PLAN_SYSTEM_PROMPT } from './plan-system-prompt'

describe('PLAN_SYSTEM_PROMPT', () => {
  it('leaves the allowed days to the request and covers music that is already out', () => {
    expect(PLAN_SYSTEM_PROMPT).toContain('Use only the days the request allows')
    expect(PLAN_SYSTEM_PROMPT).toContain('If the release is already out')
    expect(PLAN_SYSTEM_PROMPT.split('\n').length).toBeGreaterThan(1)
  })
})
