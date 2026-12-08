// Library page blocks: the taste picker (genre and artist choices, its action bar and skeleton).
import { C, T, I, F, Row, Col, img, ART, Ref } from '../../kit.mjs'
import { part, comp, slot } from '../engine.mjs'

/* a genre: its colour fills the tile, its cover sits top-left; picked tiles gain the ring and a check */
const check = (size = 24) =>
  F(
    {
      name: 'Check',
      width: size,
      height: size,
      cornerRadius: size / 2,
      fill: C.primary,
      justifyContent: 'center',
      alignItems: 'center',
    },
    [I('check', { width: size * 0.6, height: size * 0.6, fill: C.primaryForeground })],
  )
const genre = (name, { picked = false, disabled = false } = {}) =>
  comp(
    name,
    Col(
      {
        name: 'Genre',
        width: 168,
        height: 96,
        padding: 12,
        gap: 0,
        cornerRadius: 12,
        clip: true,
        justifyContent: 'space_between',
        fill: C.browseViolet,
        opacity: disabled ? 0.4 : 1,
        ...(picked ? { stroke: C.ring, strokeWidth: 3 } : {}),
      },
      [
        Row({ name: 'Top', width: 'fill_container', justifyContent: 'space_between' }, [
          part(
            'cover',
            F({ name: 'Cover', width: 36, height: 36, cornerRadius: 6, fill: img(ART.night) }),
          ),
          picked && check(),
        ]),
        part('label', T('Synth pop', { fontSize: 16, fontWeight: '700', fill: C.white })),
      ],
    ),
  )
/* an artist: round avatar (the check nests in its corner), name with the verified badge */
const artist = (name, { picked = false, disabled = false } = {}) =>
  comp(
    name,
    Col(
      {
        name: 'Artist',
        width: 120,
        gap: 8,
        alignItems: 'center',
        opacity: disabled ? 0.4 : 1,
      },
      [
        part(
          'avatar',
          F(
            {
              name: 'Avatar',
              width: 104,
              height: 104,
              cornerRadius: 52,
              padding: 2,
              layout: 'vertical',
              justifyContent: 'end',
              alignItems: 'end',
              fill: img(ART.luma),
              ...(picked ? { stroke: C.ring, strokeWidth: 3 } : {}),
            },
            [picked && check(28)],
          ),
        ),
        Row({ name: 'Name', gap: 4, justifyContent: 'center' }, [
          part('name', T('Luma Vale', { fontSize: 14, fontWeight: '600' })),
          part('verified', I('badge-check', { width: 14, height: 14, fill: C.primary })),
        ]),
        part('meta', T('Synth pop', { fontSize: 12, fill: C.mutedForeground })),
      ],
    ),
  )
const sk = (w, h, o = {}) => Ref('Jjegi', { name: 'Skeleton', width: w, height: h, ...o })

/** Registers this section's library components, in build order. */
export function register(add) {
  add(
    genre('Taste/Genre'),
    genre('Taste/Genre Selected', { picked: true }),
    genre('Taste/Genre Disabled', { disabled: true }),
    artist('Taste/Artist'),
    artist('Taste/Artist Selected', { picked: true }),
    artist('Taste/Artist Disabled', { disabled: true }),
    comp('Skeleton/Genre Tile', sk(168, 96, { cornerRadius: 12 })),
    /* the sticky footer of the picker: counts on the left, Skip / Continue (or Save) on the right */
    comp(
      'Taste/Bar',
      Row(
        {
          name: 'Taste Bar',
          width: 'fill_container',
          padding: [16, 24],
          gap: 16,
          fill: C.background,
          stroke: C.border,
          strokeWidth: { top: 1 },
        },
        [slot('content', { layout: 'horizontal', alignItems: 'center', gap: 12 })],
      ),
      { cell: 'wide' },
    ),
  )
}
