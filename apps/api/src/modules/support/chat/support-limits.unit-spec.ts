import { describe, expect, it } from '@jest/globals'
import { SUPPORT_CREATE_THROTTLE, SUPPORT_MESSAGE_THROTTLE } from './support-limits'

describe('support request limits', () => {
  it('lets one IP open 10 conversations a minute', () => {
    expect(SUPPORT_CREATE_THROTTLE).toStrictEqual({ default: { ttl: 60_000, limit: 10 } })
  })

  it('lets one IP send 20 messages a minute', () => {
    expect(SUPPORT_MESSAGE_THROTTLE).toStrictEqual({ default: { ttl: 60_000, limit: 20 } })
  })
})
