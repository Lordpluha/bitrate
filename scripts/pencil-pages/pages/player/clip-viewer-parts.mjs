// Clip viewer building blocks (ADR-0084): the viewer opens over the current page, pauses the audio
// player and plays the clip with its own sound; the track's other clips are listed beside it.
import { id, Button, img, ART } from '../../kit.mjs'
import { R, L, Row, Col, Tx, Ic, IconBtn, MHeader } from '../../ui.mjs'

export const CLIPS = [
  ['Clip/List Row Active', 'NOW WATCHING', 'Afterglow', 'Bitrate', 'clapperboard'],
  ['Clip/List Row', 'LYRIC VIDEO', 'Afterglow (Lyrics)', 'YouTube', 'youtube'],
  ['Clip/List Row', 'LIVE', 'Afterglow — Live at Volta', 'Bitrate', 'clapperboard'],
]
const clipRow = ([name, kind, title, source, icon], w) =>
  R(
    name,
    { width: w },
    {
      kind: { content: kind },
      title: { content: title },
      source: { content: source },
      sourceIcon: { icon },
    },
  )
export const clipList = (w = 320, rows = CLIPS) =>
  Col({ name: 'Clip List', width: w, gap: 6 }, [
    Tx('Eyebrow', 'CLIPS FOR THIS TRACK'),
    ...rows.map((c) => clipRow(c, w)),
  ])

/* the audio player stays paused while a clip plays; resuming is always one tap away */
export const pausedBar = (mobile) =>
  Row({ name: 'Audio Paused', width: 'fill_container', gap: 10 }, [
    Ic('circle-pause', 'Muted', 18),
    Tx('Muted', mobile ? 'Afterglow is paused' : 'Afterglow is paused while the clip plays'),
    L({ name: 'Spacer', width: 'fill_container', height: 1 }),
    Button('Resume track', 'ghost', { icon: 'play' }),
  ])
export const titleBlock = (mobile, kind = 'OFFICIAL VIDEO', title = 'Afterglow') =>
  Row(
    { name: 'Title', width: 'fill_container', alignItems: 'start' },
    [
      Col({ gap: 4, width: 'fill_container' }, [
        Tx('Eyebrow', kind),
        Tx(mobile ? 'H3' : 'H2', title),
        Tx('Muted', 'Nova & the Static · Afterglow'),
      ]),
      mobile ? null : Row({ gap: 4 }, [IconBtn('flag'), IconBtn('share-2'), IconBtn('x')]),
    ].filter(Boolean),
  )

const frame = (name, w, h, children) => ({
  type: 'frame',
  id: id(),
  name,
  width: w,
  height: h,
  clip: true,
  layout: 'vertical',
  fill: '$ds:--background',
  children: children.flat().filter(Boolean),
})

/** Desktop viewer: video and its details on the left, the clip list on the right. */
export const viewerDesktop = (name, { surface = R('Clip/Player'), info, list = clipList() } = {}) =>
  frame(name, 1440, 900, [
    L(
      {
        name: 'Viewer',
        width: 'fill_container',
        height: 'fill_container',
        gap: 40,
        padding: [40, 48],
      },
      [
        Col({ name: 'Stage', width: 960, gap: 20 }, [
          surface,
          ...(info ?? [titleBlock(false), pausedBar(false)]),
        ]),
        list,
      ],
    ),
  ])
/** Mobile viewer: a full-screen route with the video on top and the list below. */
export const viewerMobile = (name, { surface = R('Clip/Player Mobile'), info, list } = {}) =>
  frame(name, 390, 844, [
    R('Mobile/Status Bar', { width: 'fill_container' }),
    MHeader('Clip', { backIcon: 'chevron-down', actions: ['flag', 'share-2'] }),
    L(
      {
        name: 'Content',
        width: 'fill_container',
        height: 'fill_container',
        layout: 'vertical',
        gap: 18,
        padding: [4, 16, 24, 16],
      },
      [
        surface,
        ...(info ?? [titleBlock(true), pausedBar(true)]),
        list === undefined ? clipList('fill_container') : list,
      ],
    ),
  ])

/* clip cards on album and artist pages; each opens the viewer */
const CARDS = [
  ['OFFICIAL VIDEO', 'Afterglow', 'Bitrate', 'clapperboard', 'stage', '3:51'],
  ['LYRIC VIDEO', 'Afterglow (Lyrics)', 'YouTube', 'youtube', 'luma', '3:44'],
  ['LIVE', 'Glass Horizon — Live at Volta', 'Bitrate', 'clapperboard', 'hero', '5:12'],
]
export const clipCards = (n = 3) =>
  CARDS.slice(0, n).map(([kind, title, source, icon, art, d]) =>
    R(
      'Clip/Card',
      { name: `Clip / ${title}` },
      {
        poster: { fill: img(ART[art]) },
        kind: { content: kind },
        title: { content: title },
        source: { content: source },
        sourceIcon: { icon },
        duration: { content: d },
      },
    ),
  )
