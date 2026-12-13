// Library page blocks: clip cards, list rows, the clip badge and the track row that carries it (ADR-0084).
import { C, T, I, F, Row, Col, img, ART, Ref } from '../../kit.mjs'
import { part, comp, cover, muted, reg } from '../engine.mjs'

const duration = (d = '3:51') =>
  part(
    'duration',
    Row({ name: 'Duration', padding: [2, 6], cornerRadius: 4, fill: C.scrim }, [
      T(d, { fontSize: 11, fontFamily: 'JetBrains Mono', fill: C.white }),
    ]),
  )
const thumb = (w, children = [duration()]) =>
  part(
    'poster',
    F(
      {
        name: 'Poster',
        width: w,
        height: Math.round((w * 9) / 16),
        cornerRadius: 10,
        clip: true,
        layout: 'vertical',
        justifyContent: 'end',
        alignItems: 'end',
        padding: 6,
        fill: img(ART.stage),
      },
      children,
    ),
  )
const kind = (k = 'OFFICIAL VIDEO') =>
  part('kind', T(k, { fontSize: 11, fontWeight: '600', letterSpacing: 0.6, fill: C.textBrand }))
const source = (s = 'Bitrate') =>
  Row({ name: 'Source', gap: 4 }, [
    part('sourceIcon', I('clapperboard', { width: 12, height: 12 })),
    part('source', muted(s, { fontSize: 12 })),
  ])

const card = () =>
  comp(
    'Clip/Card',
    Col({ name: 'Clip Card', width: 280, gap: 8 }, [
      thumb(280),
      Col({ name: 'Meta', gap: 2, width: 'fill_container' }, [
        kind(),
        part('title', T('Afterglow', { fontSize: 14, fontWeight: '600' })),
        source(),
      ]),
    ]),
  )
const bar = (w) => F({ name: 'Line', width: w, height: 10, cornerRadius: 5, fill: C.muted })
const cardSkeleton = () =>
  comp(
    'Clip/Card Skeleton',
    Col({ name: 'Clip Card Skeleton', width: 280, gap: 10 }, [
      F({ name: 'Poster', width: 280, height: 158, cornerRadius: 10, fill: C.muted }),
      bar(90),
      bar(180),
    ]),
  )
const listRow = (name, active) =>
  comp(
    name,
    Row(
      {
        name: 'Clip Row',
        width: 320,
        padding: 8,
        gap: 12,
        cornerRadius: 10,
        fill: active ? C.secondary : undefined,
        alignItems: 'center',
      },
      [
        thumb(112),
        Col({ name: 'Meta', gap: 2, width: 'fill_container' }, [
          kind(active ? 'NOW WATCHING' : 'LYRIC VIDEO'),
          part(
            'title',
            T(active ? 'Afterglow' : 'Afterglow (Lyrics)', { fontSize: 13, fontWeight: '600' }),
          ),
          source(active ? 'Bitrate' : 'YouTube'),
        ]),
      ],
    ),
  )
const badge = () =>
  comp(
    'Clip/Badge',
    Row({ name: 'Clip Badge', gap: 4, padding: [2, 6], cornerRadius: 4, fill: C.secondary }, [
      I('clapperboard', { width: 12, height: 12, fill: C.foreground }),
      part('label', T('Clip', { fontSize: 11, fontWeight: '600' })),
    ]),
  )
/* same columns as Track Row/Default (42 · fluid · 260 · 130 · 90) with the badge after the title */
const trackRow = () =>
  comp(
    'Track Row/With Clip',
    Row(
      { name: 'Track Row', width: 'fill_container', height: 68, padding: [6, 0], cornerRadius: 8 },
      [
        F(
          {
            name: 'Number Cell',
            width: 42,
            height: 'fill_container',
            justifyContent: 'center',
            alignItems: 'center',
          },
          [part('number', muted('2', { fontSize: 14 }))],
        ),
        Row({ name: 'Title Cell', gap: 12, width: 'fill_container' }, [
          part('cover', cover({ width: 46, height: 46, cornerRadius: 6 })),
          Col({ gap: 2 }, [
            Row({ name: 'Title Line', gap: 8 }, [
              part('title', T('Glass Horizon', { fontWeight: '600' })),
              Ref(reg['Clip/Badge'].id, { name: 'Clip Badge' }),
            ]),
            part('artist', muted('Nova & the Static')),
          ]),
        ]),
        part('album', muted('Afterglow', { width: 260, textGrowth: 'fixed-width' })),
        part(
          'added',
          T('2 days ago', {
            fontSize: 12,
            fill: C.textSubdued,
            width: 130,
            textGrowth: 'fixed-width',
          }),
        ),
        Row({ name: 'Actions', width: 90, gap: 14, justifyContent: 'end' }, [
          part('duration', muted('4:28')),
        ]),
      ],
    ),
    { cell: 'wide' },
  )

/** Registers this section's library components, in build order. */
export function register(add) {
  add(
    card(),
    cardSkeleton(),
    listRow('Clip/List Row'),
    listRow('Clip/List Row Active', true),
    badge(),
    trackRow(),
  )
}
