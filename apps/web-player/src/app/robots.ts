import { getSiteUrl } from '@shared/constants/site'
import type { MetadataRoute } from 'next'

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      /** Shared player links to the catalogue redirect a crawler to the public page. */
      allow: ['/', '/main/album/', '/main/artist/'],
      /**
       * The rest of the player never renders for a crawler. Auth pages are left crawlable on
       * purpose: they are `noindex`, which a crawler has to fetch the page to see.
       */
      disallow: '/main/',
    },
    sitemap: `${getSiteUrl()}/sitemap.xml`,
  }
}
