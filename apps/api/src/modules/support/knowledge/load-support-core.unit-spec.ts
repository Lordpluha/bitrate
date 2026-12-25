import { describe, expect, it } from '@jest/globals'
import { loadSupportCore } from './load-support-core'

describe('loadSupportCore', () => {
  it('loads the support core with its guards', async () => {
    const core = await loadSupportCore()

    expect(core.isLocale('en')).toBe(true)
    expect(core.isLocale('xx-unknown')).toBe(false)
  })
})
