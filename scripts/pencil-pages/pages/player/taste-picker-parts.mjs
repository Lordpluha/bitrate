// Building blocks of the taste picker screens: genre and artist grids, the action bar and the frames.
import { id, img } from '../../kit.mjs'
import { ART, Badge, Button, C, Col, L, Logo, R, Row, Spacer, Tx, fitStates } from '../../ui.mjs'

/* up to 40 genres and 30 artists come from the API; the screens show the first rows */
export const GENRES = [
  ['Synth pop', 'browseViolet', 'night'],
  ['Dream pop', 'browseLilac', 'afterglow'],
  ['Electronic', 'browseBlue', 'static'],
  ['Indie rock', 'browseRust', 'drift'],
  ['Ambient', 'browseDeepGreen', 'echoes'],
  ['Hip-hop', 'browseRed', 'stage'],
  ['Jazz', 'browseNavy', 'hero'],
  ['Techno', 'browseMagenta', 'static'],
  ['Folk', 'browseCopper', 'drift'],
  ['R&B', 'browseRose', 'afterglow'],
  ['Lo-fi', 'browseBlueGrey', 'echoes'],
  ['Classical', 'browseGrey', 'luma'],
]
export const ARTISTS = [
  ['Luma Vale', 'luma', 'Synth pop', true],
  ['Mira Sol', 'night', 'Dream pop', true],
  ['Nova & the Static', 'afterglow', 'Synth pop', false],
  ['Kite Harbor', 'static', 'Electronic', true],
  ['Lumen Choir', 'echoes', 'Ambient', false],
  ['Drift Control', 'drift', 'Indie rock', false],
  ['Maya Chen', 'avatar3', 'Lo-fi', true],
  ['Noor Aziz', 'avatar1', 'Ambient', false],
  ['Static Bloom', 'avatar4', 'Electronic', false],
  ['Velvet Coast', 'avatar2', 'Dream pop', true],
  ['Glass Harbour', 'hero', 'Indie rock', false],
  ['Signal Choir', 'stage', 'Synth pop', false],
]

/** kind: 'pick' | 'idle' | 'off' (limit reached and not picked) */
const variant = (base, kind) =>
  kind === 'pick' ? `${base} Selected` : kind === 'off' ? `${base} Disabled` : base
export const genreTile = ([g, c, art], kind, w) =>
  R(
    variant('Taste/Genre', kind),
    { name: `Genre / ${g}`, fill: C[c], ...(w ? { width: w } : {}) },
    { label: { content: g }, cover: { fill: img(ART[art]) } },
  )
export const artistTile = ([a, art, g, verified], kind, w) =>
  R(
    variant('Taste/Artist', kind),
    { name: `Artist / ${a}`, ...(w ? { width: w } : {}) },
    {
      avatar: { fill: img(ART[art]) },
      name: { content: a },
      meta: { content: g },
      verified: verified ? undefined : { enabled: false },
    },
  )
/** Rows of `cols` cells; `kindOf(i)` says whether cell i is picked, idle or off. */
export const grid = (items, cols, cell, gap) =>
  Col(
    { name: 'Grid', gap, width: 'fill_container' },
    Array.from({ length: Math.ceil(items.length / cols) }, (_, r) =>
      Row(
        { name: 'Grid Row', gap },
        items.slice(r * cols, r * cols + cols).map((it, i) => cell(it, r * cols + i)),
      ),
    ),
  )
export const pickedKind = (picked, full) => (i) =>
  picked.includes(i) ? 'pick' : full ? 'off' : 'idle'

/** Section head: title, the running count against the limit, and a hint. */
export const sectionHead = (title, count, hint) =>
  Row({ name: `${title} Head`, width: 'fill_container', gap: 10 }, [
    Tx('H3', title),
    count && Badge(count, 'secondary'),
    Spacer(),
    hint && Tx('Muted', hint),
  ])

/** The sticky footer: counts, then Skip + Continue in onboarding or Cancel + Save from Settings. */
export const bar = (
  mobile,
  { summary, hint, primary = 'Continue', secondary = 'Skip for now', busy, primaryVariant } = {},
) =>
  R(
    'Taste/Bar',
    { width: 'fill_container', ...(mobile ? { padding: [12, 16, 28, 16] } : {}) },
    {
      content: L(
        {
          name: 'Bar Content',
          width: 'fill_container',
          layout: mobile ? 'vertical' : 'horizontal',
          gap: mobile ? 10 : 12,
          alignItems: mobile ? 'stretch' : 'center',
        },
        [
          Col({ gap: 2, width: 'fill_container' }, [
            summary && Tx('Body Strong', summary),
            hint && Tx('Muted', hint, mobile ? { wrap: true } : {}),
          ]),
          busy && R('Status/Loading', {}, { label: { content: busy } }),
          Row({ name: 'Actions', gap: 10, ...(mobile ? { width: 'fill_container' } : {}) }, [
            secondary && Button(secondary, 'ghost', mobile ? { width: 'fill_container' } : {}),
            primary &&
              Button(
                primary,
                primaryVariant ?? 'default',
                mobile ? { width: 'fill_container' } : {},
              ),
          ]),
        ],
      ),
    },
  )

/* the picker is full screen: it opens right after sign-up (no app shell yet) and from Settings */
const root = (name, w, h, children) => ({
  type: 'frame',
  id: id(),
  name,
  width: w,
  height: h,
  clip: true,
  layout: 'vertical',
  fill: C.background,
  children: children.flat().filter(Boolean),
})
export const desktopFrame = (name, { top, body, footer, height = 1000 }) =>
  root(name, 1440, height, [
    L({ name: 'Top', width: 'fill_container', padding: [20, 32], alignItems: 'center', gap: 12 }, [
      top ?? Logo(),
    ]),
    L(
      {
        name: 'Body',
        width: 'fill_container',
        height: 'fill_container',
        layout: 'vertical',
        alignItems: 'center',
        clip: true,
      },
      [
        Col(
          { name: 'Column', width: 1088, gap: 28, padding: [8, 0, 32, 0] },
          fitStates(body, false),
        ),
      ],
    ),
    footer,
  ])
export const mobileFrame = (name, { header, body, footer, height = 1500 }) =>
  root(name, 390, height, [
    R('Mobile/Status Bar', { width: 'fill_container' }),
    header,
    L(
      {
        name: 'Content',
        width: 'fill_container',
        height: 'fill_container',
        layout: 'vertical',
        gap: 20,
        padding: [8, 16, 16, 16],
        clip: true,
      },
      fitStates(body, true),
    ),
    footer,
  ])
