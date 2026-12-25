import { describe, expect, it } from '@jest/globals'
import { ACCOUNT_PURGE_EVERY_MS } from './account-purge.queue'

describe('account-purge queue', () => {
  it('sweeps every six hours', () => {
    expect(ACCOUNT_PURGE_EVERY_MS).toBe(21_600_000)
  })
})
