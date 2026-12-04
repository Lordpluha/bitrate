import { LEGAL_DOCUMENTS } from '@shared/legal'
import { LANDING_PATHS, ROUTES } from '@shared/routes'
import { toAbsoluteUrl } from '@shared/seo'

export const dynamic = 'force-static'

const legalLinks = () =>
  LEGAL_DOCUMENTS.filter(({ draft }) => !draft)
    .map(
      ({ slug, title }) => `- [${title}](${toAbsoluteUrl(ROUTES.legal(slug))})`,
    )
    .join('\n')

/**
 * The site in brief for AI assistants (llmstxt.org). Every claim matches the landing FAQ; change
 * them together.
 */
export const GET = () =>
  new Response(
    `# Bitrate

> Bitrate is a free music streaming service for independent artists. It runs in any modern browser, has no ads and is open source under the MIT licence.

- The music is published on Bitrate by the artists themselves.
- Listening is free, with no trial and no card, and needs an account: Google, Facebook, or an email and a password.
- Sound quality is up to 320 kbps.
- Artist pages are at \`/artist/<username>\` and releases at \`/album/<id>\`. Both open without an account and show the track list; playback needs one.

## Pages

- [Home](${toAbsoluteUrl(ROUTES.landing)}): what Bitrate offers, with answers to common questions. Also in [Polish](${toAbsoluteUrl(LANDING_PATHS.pl)}) and [Ukrainian](${toAbsoluteUrl(LANDING_PATHS.uk)})
- [Sitemap](${toAbsoluteUrl('/sitemap.xml')}): every public artist and release
- [Sign up](${toAbsoluteUrl(ROUTES.auth.registration)}): create a free listener account

## Legal

${legalLinks()}

## Optional

- [Bitrate for Artists](https://artists.bitrate.me): where artists publish their music
- [Source code](https://github.com/Lordpluha/bitrate)
`,
    { headers: { 'Content-Type': 'text/plain; charset=utf-8' } },
  )
