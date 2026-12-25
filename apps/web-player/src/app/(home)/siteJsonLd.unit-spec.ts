import { SITE_NAME } from '@shared/constants/site'
import { toAbsoluteUrl } from '@shared/seo'
import { describe, expect, it } from 'vitest'
import { siteJsonLd } from './siteJsonLd'

describe('siteJsonLd', () => {
  it('describes the site and its publisher with the logo and profiles', () => {
    expect(siteJsonLd()).toEqual({
      '@type': 'WebSite',
      name: SITE_NAME,
      publisher: {
        '@type': 'Organization',
        logo: toAbsoluteUrl('/icon-512.png'),
        name: SITE_NAME,
        sameAs: ['https://github.com/Lordpluha/bitrate'],
        url: toAbsoluteUrl('/'),
      },
      url: toAbsoluteUrl('/'),
    })
  })
})
