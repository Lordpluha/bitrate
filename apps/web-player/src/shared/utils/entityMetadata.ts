import type { Metadata } from 'next'

/** A page without a cover of its own is shared with the site's card. */
const DEFAULT_IMAGE = '/opengraph-image.png'

type EntityMetadataInput = {
  description: string
  image?: string
  path: string
  title: string
}

export const buildEntityMetadata = ({
  description,
  image,
  path,
  title,
}: EntityMetadataInput): Metadata => ({
  title,
  description,
  alternates: {
    canonical: path,
  },
  openGraph: {
    type: 'website',
    title,
    description,
    url: path,
    images: [{ url: image ?? DEFAULT_IMAGE, alt: title }],
  },
  twitter: {
    /** Covers are square; the large card would crop them. */
    card: image ? 'summary' : 'summary_large_image',
    title,
    description,
    images: [image ?? DEFAULT_IMAGE],
  },
})
