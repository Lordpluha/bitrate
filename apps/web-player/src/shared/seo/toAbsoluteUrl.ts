import { getSiteUrl } from '@shared/constants/site'

/** A site path as the absolute URL that structured data and sitemaps need. */
export const toAbsoluteUrl = (path: string) => new URL(path, getSiteUrl()).href
