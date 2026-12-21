import { describe, expect, it } from 'vitest'
import { landingMetadata } from './landingMetadata'

describe('landingMetadata', () => {
  it('makes the localised landing the canonical page and links every language', () => {
    const metadata = landingMetadata('pl')

    expect(metadata.alternates?.canonical).toBe('/pl')
    expect(metadata.alternates?.languages).toEqual({
      en: '/',
      pl: '/pl',
      uk: '/uk',
      'x-default': '/',
    })
  })

  it('uses the title as is, without the site template', () => {
    const metadata = landingMetadata('uk')

    expect(metadata.title).toEqual({
      absolute: 'Bitrate: слухати музику онлайн безкоштовно й без реклами',
    })
  })

  it('shares the page in its language with the Open Graph territory', () => {
    const metadata = landingMetadata('uk')

    expect(metadata.openGraph).toMatchObject({
      locale: 'uk_UA',
      title: 'Bitrate: слухати музику онлайн безкоштовно й без реклами',
      url: '/uk',
    })
  })

  it('keeps the shared description and card for each language', () => {
    const metadata = landingMetadata('en')

    expect(metadata.description).toMatch(/^Stream independent artists/)
    expect(metadata.openGraph).toMatchObject({ locale: 'en_US', url: '/' })
    expect(metadata.twitter).toMatchObject({ card: 'summary_large_image' })
  })
})
