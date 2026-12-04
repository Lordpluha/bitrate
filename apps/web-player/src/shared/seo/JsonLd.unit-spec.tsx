import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'
import { JsonLd } from './JsonLd'

it('keeps an artist-supplied name inside the script tag', () => {
  const name = '</script><script>alert(1)</script>'

  const html = renderToStaticMarkup(
    <JsonLd node={{ '@type': 'MusicGroup', name }} />,
  )

  const json = /^<script type="application\/ld\+json">([^<]*)<\/script>$/.exec(
    html,
  )?.[1]
  expect(JSON.parse(json ?? '')).toEqual({
    '@context': 'https://schema.org',
    '@type': 'MusicGroup',
    name,
  })
})
