// Clip pieces of the artist workspace (ADR-0084, specs/track-clips.md): the clip row of a recording's
// clips dialog (poster, kind, title, source and duration, a status chip and its actions), the preview of a
// checked YouTube link, and the clip card of the public artist page.
import { C, Col, F, I, Row, T } from '../kit.mjs'
import { artistPaint } from './paint.mjs'

/** Landscape posters live beside the album covers in the player library's assets. */
export const POSTER_ART = '../../web-player-design/design-system/assets/hero/'

/** Adds the clip row, the YouTube link preview and the public clip card to the library. */
export function addClips(lib) {
  const { comp, part, add, slot } = lib
  const paint = artistPaint()
  const wrap = { width: 'fill_container', textGrowth: 'fixed-width', lineHeight: 1.5 }
  const strong = (s) => T(s, { fontSize: 13, fontWeight: '500', fill: C.artistForeground, ...wrap })
  const small = (s) => T(s, { fontSize: 11, fill: C.artistTextSecondary, ...wrap })
  const eyebrow = (s) =>
    T(s, { fontSize: 10, fontWeight: '600', letterSpacing: 0.6, fill: C.artistTextSecondary })
  const poster = (w, file = 'stage.png') =>
    part(
      'poster',
      F({
        name: 'Poster',
        width: w,
        height: Math.round((w * 9) / 16),
        cornerRadius: 8,
        fill: { type: 'image', url: `${POSTER_ART}${file}`, mode: 'cover' },
      }),
    )
  /* the clips dialog row: reorder, poster, text, status chip and the row actions */
  add(
    comp(
      'Clip/Row',
      Row(
        {
          name: 'Clip Row',
          width: 560,
          gap: 12,
          padding: [10, 0],
          alignItems: 'center',
          ...paint.hairline(),
        },
        [
          part('grip', I('grip-vertical', { width: 16, height: 16, fill: C.artistIcon })),
          poster(96),
          Col({ name: 'Text', gap: 2, width: 'fill_container' }, [
            part('kind', eyebrow('OFFICIAL VIDEO')),
            part('title', strong('Night Signal')),
            Row({ name: 'Source', gap: 6, width: 'fill_container' }, [
              part('sourceIcon', I('clapperboard', { width: 12, height: 12, fill: C.artistIcon })),
              part('meta', small('Uploaded · 3:51 · 480p, 720p')),
            ]),
          ]),
          slot('status', { layout: 'horizontal', width: 'fit_content', gap: 6 }),
          slot('trail', {
            layout: 'horizontal',
            width: 'fit_content',
            gap: 6,
            alignItems: 'center',
          }),
        ],
      ),
    ),
  )
  /* a YouTube link once oEmbed has checked it: thumbnail, YouTube title and the embeddable note */
  add(
    comp(
      'Clip/Link Preview',
      Row(
        {
          name: 'Link Preview',
          width: 440,
          gap: 12,
          padding: 10,
          cornerRadius: 10,
          alignItems: 'center',
          ...paint.control(),
        },
        [
          poster(112, 'luma-vale.png'),
          Col({ name: 'Text', gap: 4, width: 'fill_container' }, [
            part('title', strong('Night Signal (Official Lyric Video)')),
            part('meta', small('YouTube · Luma Vale · 3:44')),
            Row({ name: 'Check', gap: 6, width: 'fill_container' }, [
              part(
                'checkIcon',
                I('circle-check', { width: 13, height: 13, fill: C.artistStatusReady }),
              ),
              part('check', small('Can be embedded on Bitrate')),
            ]),
          ]),
        ],
      ),
    ),
  )
  /* the public artist page card */
  add(
    comp(
      'Clip/Card',
      Col({ name: 'Clip Card', width: 248, gap: 8 }, [
        poster(248),
        Col({ name: 'Text', gap: 2, width: 'fill_container' }, [
          part('kind', eyebrow('OFFICIAL VIDEO')),
          part('title', strong('Night Signal')),
          part('meta', small('3:51')),
        ]),
      ]),
    ),
  )
}
