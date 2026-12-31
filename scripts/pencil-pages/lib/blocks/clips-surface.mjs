// Library page blocks: the clip viewer surfaces (ADR-0084). A clip is a 16:9 video with its own sound;
// uploads play in <bitrate-video>, YouTube clips load behind a click-to-load facade.
import { C, T, I, F, Row, Col, img, ART, Button, Ref } from '../../kit.mjs'
import { part, comp, reg } from '../engine.mjs'

/* desktop viewer is 960 wide, mobile 358; the video keeps 16:9 */
const SIZES = [
  ['', 960],
  [' Mobile', 358],
]
const h169 = (w) => Math.round((w * 9) / 16)
const onMedia = (s, o = {}) => T(s, { fontSize: 13, fill: C.white, ...o })
const mediaIcon = (icon, size = 20) => I(icon, { width: size, height: size, fill: C.white })

/* the poster frame: a vertical flex box whose children sit over the artwork */
const poster = (w, children, o = {}) =>
  part(
    'poster',
    F(
      {
        name: 'Video',
        width: w,
        height: h169(w),
        layout: 'vertical',
        cornerRadius: 12,
        clip: true,
        fill: img(ART.stage),
        ...o,
      },
      children,
    ),
  )
/* a full-size scrim layer, nested so the layout stays pure flex */
const scrim = (children, o = {}) =>
  F(
    {
      name: 'Scrim',
      width: 'fill_container',
      height: 'fill_container',
      layout: 'vertical',
      fill: C.scrim,
      justifyContent: 'center',
      alignItems: 'center',
      gap: 12,
      ...o,
    },
    children,
  )

const seek = (w) =>
  Row({ name: 'Seek', width: 'fill_container', gap: 0, height: 4 }, [
    F({ name: 'Played', width: Math.round(w * 0.38), height: 4, fill: C.primary, cornerRadius: 2 }),
    F({ name: 'Rest', width: 'fill_container', height: 4, fill: C.whiteAlpha30, cornerRadius: 2 }),
  ])
const controls = (w, mobile) =>
  Col(
    {
      name: 'Controls',
      width: 'fill_container',
      gap: 10,
      padding: mobile ? [8, 12] : [12, 16],
      fill: C.scrim,
    },
    [
      seek(w),
      Row(
        { name: 'Buttons', width: 'fill_container', gap: mobile ? 14 : 18 },
        [
          part('playIcon', mediaIcon('pause')),
          mobile ? null : mediaIcon('volume-2'),
          part('time', onMedia('1:24 / 3:51', { fontFamily: 'JetBrains Mono', fontSize: 12 })),
          F({ name: 'Spacer', width: 'fill_container', height: 1 }),
          part(
            'quality',
            Row(
              {
                name: 'Quality',
                gap: 4,
                padding: [2, 6],
                cornerRadius: 4,
                stroke: C.whiteAlpha30,
                strokeWidth: 1,
              },
              [onMedia('720p', { fontSize: 11, fontWeight: '600' })],
            ),
          ),
          mobile ? null : mediaIcon('picture-in-picture-2'),
          mediaIcon('maximize'),
        ].filter(Boolean),
      ),
    ],
  )

const player = (sfx, w) =>
  comp(
    `Clip/Player${sfx}`,
    poster(w, [
      F({ name: 'Picture', width: 'fill_container', height: 'fill_container' }),
      controls(w, !!sfx),
    ]),
    { cell: 'wide' },
  )
const loading = (sfx, w) =>
  comp(
    `Clip/Player Loading${sfx}`,
    poster(w, [
      scrim([
        Ref(reg['Loader/Spinner'].id, { name: 'Spinner' }),
        part('label', onMedia('Loading clip…')),
      ]),
    ]),
    { cell: 'wide' },
  )
const facade = (sfx, w) =>
  comp(
    `Clip/YouTube Facade${sfx}`,
    poster(
      w,
      [
        scrim(
          [
            F(
              {
                name: 'Play',
                width: 64,
                height: 64,
                cornerRadius: 32,
                fill: C.primary,
                justifyContent: 'center',
                alignItems: 'center',
              },
              [I('play', { width: 28, height: 28, fill: C.primaryForeground })],
            ),
            part(
              'title',
              onMedia('Afterglow (Official Video)', { fontSize: sfx ? 14 : 18, fontWeight: '600' }),
            ),
            Row({ name: 'Notice', gap: 6 }, [
              mediaIcon('shield-check', 14),
              part(
                'notice',
                onMedia('Plays from YouTube. Loading it shares data with Google.', {
                  fontSize: 12,
                }),
              ),
            ]),
          ],
          { padding: 16 },
        ),
      ],
      { fill: img(ART.luma) },
    ),
    { cell: 'wide' },
  )
const unavailable = (sfx, w) =>
  comp(
    `Clip/Unavailable${sfx}`,
    poster(
      w,
      [
        I('video-off', { width: 32, height: 32, fill: C.mutedForeground }),
        part('title', T('This clip is unavailable', { fontSize: 16, fontWeight: '600' })),
        part(
          'desc',
          T('It was removed from YouTube or taken down.', {
            fontSize: 13,
            fill: C.mutedForeground,
          }),
        ),
      ],
      { fill: C.muted, justifyContent: 'center', alignItems: 'center', gap: 10, padding: 16 },
    ),
    { cell: 'wide' },
  )
const ended = (sfx, w) =>
  comp(
    `Clip/Ended${sfx}`,
    poster(w, [
      scrim([
        part('title', onMedia('Clip ended', { fontSize: 18, fontWeight: '600' })),
        Row({ name: 'Actions', gap: 10 }, [
          part('replay', Button('Replay', 'outline', { icon: 'rotate-ccw' })),
          part('resume', Button('Resume track', 'default', { icon: 'play' })),
        ]),
      ]),
    ]),
    { cell: 'wide' },
  )

/** Registers this section's library components, in build order. */
export function register(add) {
  for (const [sfx, w] of SIZES) {
    add(player(sfx, w), loading(sfx, w), facade(sfx, w), unavailable(sfx, w), ended(sfx, w))
  }
}
