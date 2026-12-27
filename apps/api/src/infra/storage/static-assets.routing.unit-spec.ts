import { describe, expect, it } from '@jest/globals'
import { RequestMethod } from '@nestjs/common'
import { STATIC_ASSETS_GLOBAL_PREFIX_OPTIONS } from './static-assets.routing'

describe('STATIC_ASSETS_GLOBAL_PREFIX_OPTIONS', () => {
  it('keeps only GET /static/* outside the global API prefix', () => {
    expect(STATIC_ASSETS_GLOBAL_PREFIX_OPTIONS).toEqual({
      exclude: [{ path: 'static/*path', method: RequestMethod.GET }],
    })
  })
})
