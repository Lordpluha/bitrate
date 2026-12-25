// Library page blocks: recommendation reasons ("Why this?") and play sources (radio, autoplay).
import { C, T, I, F, Row, Col, img, ART } from '../../kit.mjs'
import { part, comp } from '../engine.mjs'

/* the reason line every recommended item carries; the icon names the reason kind */
const reasonLine = (w) =>
  Row({ name: 'Reason', gap: 6, width: w }, [
    part('reasonIcon', I('history', { width: 14, height: 14, fill: C.primary })),
    part(
      'reason',
      T('Because you listened to Night Signal', {
        fontSize: 12,
        fill: C.mutedForeground,
        textGrowth: 'fixed-width',
        width: 'fill_container',
      }),
    ),
  ])
/** Registers this section's library components, in build order. */
export function register(add) {
  add(
    comp(
      'Reason/Line',
      Row({ name: 'Reason', gap: 6 }, [
        part('icon', I('history', { width: 14, height: 14, fill: C.primary })),
        part(
          'text',
          T('Because you listened to Night Signal', { fontSize: 12, fill: C.mutedForeground }),
        ),
      ]),
    ),
    /* a "Made For You" card: artwork, title, artist and the reason; ⓘ opens "Why this?" */
    comp(
      'Card/Recommended',
      Col({ name: 'Recommended Card', width: 176, gap: 8, padding: 10, cornerRadius: 12 }, [
        part(
          'cover',
          F({ name: 'Cover', width: 156, height: 156, cornerRadius: 8, fill: img(ART.night) }),
        ),
        Row({ name: 'Head', gap: 6, width: 'fill_container' }, [
          Col({ name: 'Text', gap: 2, width: 'fill_container' }, [
            part('title', T('Night Signal', { fontSize: 14, fontWeight: '600' })),
            part('sub', T('Mira Sol', { fontSize: 13, fill: C.mutedForeground })),
          ]),
          part('why', I('info', { width: 16, height: 16, fill: C.mutedForeground })),
        ]),
        reasonLine('fill_container'),
      ]),
    ),
    /* the same on a phone: a list row with the reason under the artist */
    comp(
      'Track Row/Recommended',
      Row({ name: 'Recommended Row', width: 'fill_container', gap: 12, padding: [6, 0] }, [
        part(
          'cover',
          F({ name: 'Cover', width: 52, height: 52, cornerRadius: 6, fill: img(ART.night) }),
        ),
        Col({ name: 'Text', gap: 2, width: 'fill_container' }, [
          part('title', T('Night Signal', { fontSize: 15, fontWeight: '600' })),
          part('meta', T('Mira Sol', { fontSize: 13, fill: C.mutedForeground })),
          reasonLine('fill_container'),
        ]),
        part('why', I('info', { width: 20, height: 20, fill: C.mutedForeground })),
      ]),
    ),
    /* where the queue plays from: radio, autoplay, a playlist; a tinted icon tile, title and meta */
    comp(
      'Queue/Source',
      Row({ name: 'Queue Source', width: 'fill_container', gap: 12, padding: [8, 0] }, [
        F(
          {
            name: 'Icon Tile',
            width: 36,
            height: 36,
            cornerRadius: 8,
            fill: C.secondary,
            justifyContent: 'center',
            alignItems: 'center',
          },
          [part('icon', I('radio', { width: 18, height: 18, fill: C.primary }))],
        ),
        Col({ name: 'Text', gap: 2, width: 'fill_container' }, [
          part('title', T('Radio · based on Afterglow', { fontSize: 15, fontWeight: '600' })),
          part(
            'meta',
            T('Similar tracks keep coming as you listen', {
              fontSize: 12,
              fill: C.mutedForeground,
            }),
          ),
        ]),
      ]),
      { cell: 'medium' },
    ),
  )
}
