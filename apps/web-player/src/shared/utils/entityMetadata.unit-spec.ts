import { describe, expect, it } from 'vitest'
import { buildEntityMetadata } from './entityMetadata'

const input = {
  description: 'Synthwave from Kyiv',
  path: '/artist/luma_vale',
  title: 'Luma Vale',
}

describe('buildEntityMetadata', () => {
  it('shares the cover as a small card when the page has one', () => {
    expect(
      buildEntityMetadata({ ...input, image: 'https://cdn.test/cover.jpg' }),
    ).toEqual({
      title: 'Luma Vale',
      description: 'Synthwave from Kyiv',
      alternates: { canonical: '/artist/luma_vale' },
      openGraph: {
        type: 'website',
        title: 'Luma Vale',
        description: 'Synthwave from Kyiv',
        url: '/artist/luma_vale',
        images: [{ url: 'https://cdn.test/cover.jpg', alt: 'Luma Vale' }],
      },
      twitter: {
        card: 'summary',
        title: 'Luma Vale',
        description: 'Synthwave from Kyiv',
        images: ['https://cdn.test/cover.jpg'],
      },
    })
  })

  it("falls back to the site's large card without a cover", () => {
    const metadata = buildEntityMetadata(input)

    expect(metadata.openGraph?.images).toEqual([
      { url: '/opengraph-image.png', alt: 'Luma Vale' },
    ])
    expect(metadata.twitter).toEqual({
      card: 'summary_large_image',
      title: 'Luma Vale',
      description: 'Synthwave from Kyiv',
      images: ['/opengraph-image.png'],
    })
  })
})
