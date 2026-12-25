import { describe, expect, it } from 'vitest'
import { shouldOfferTastePicker } from './shouldOfferTastePicker'

describe('shouldOfferTastePicker', () => {
  it('offers the picker to a listener who has not answered it', () => {
    expect(
      shouldOfferTastePicker({
        offered: false,
        pathname: '/main',
        status: 'PENDING',
      }),
    ).toBe(true)
  })

  it('leaves alone a listener who saved or skipped it', () => {
    for (const status of ['DONE', 'SKIPPED'] as const) {
      expect(
        shouldOfferTastePicker({ offered: false, pathname: '/main', status }),
      ).toBe(false)
    }
  })

  it('offers it once a session and never on the picker itself', () => {
    expect(
      shouldOfferTastePicker({
        offered: true,
        pathname: '/main',
        status: 'PENDING',
      }),
    ).toBe(false)
    expect(
      shouldOfferTastePicker({
        offered: false,
        pathname: '/main/taste',
        status: 'PENDING',
      }),
    ).toBe(false)
  })

  it('waits until the status is known', () => {
    expect(
      shouldOfferTastePicker({
        offered: false,
        pathname: '/main',
        status: undefined,
      }),
    ).toBe(false)
  })
})
