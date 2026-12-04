import { SITE_NAME } from '@shared/constants/site'
import { ROUTES } from '@shared/routes'
import { type JsonLdNode, toAbsoluteUrl } from '@shared/seo'

/** The site and its publisher: where Google reads the site name and logo for results. */
export const siteJsonLd = (): JsonLdNode => ({
  '@type': 'WebSite',
  name: SITE_NAME,
  publisher: {
    '@type': 'Organization',
    logo: toAbsoluteUrl('/icon-512.png'),
    name: SITE_NAME,
    sameAs: ['https://github.com/Lordpluha/bitrate'],
    url: toAbsoluteUrl(ROUTES.landing),
  },
  url: toAbsoluteUrl(ROUTES.landing),
})
