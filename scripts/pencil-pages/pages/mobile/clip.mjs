// Native app: the clip viewer (ADR-0084). Opened from Now playing; it pauses the track and plays the clip
// with its own sound. Uploaded clips play in expo-video (ClearKey on Android, the clear 720p rendition on
// iOS); YouTube clips load in a WebView behind a click-to-load facade. iOS builds can turn clips off.
import { Button } from '../../kit.mjs'
import { Col, IconBtn, R, Row, Tx } from '../../ui.mjs'
import { ModalScreen, ms } from './shell.mjs'

const ROWS = [
  ['OFFICIAL VIDEO', 'Afterglow', 'Bitrate', 'clapperboard'],
  ['LYRIC VIDEO', 'Afterglow (Lyrics)', 'YouTube', 'youtube'],
]
const top = () =>
  Row({ name: 'Top', width: 'fill_container', justifyContent: 'space_between' }, [
    IconBtn('chevron-down'),
    Tx('Body Strong', 'Clip'),
    IconBtn('flag'),
  ])
const info = (kind = 'OFFICIAL VIDEO', title = 'Afterglow') =>
  Col({ name: 'Meta', gap: 4, width: 'fill_container' }, [
    Tx('Eyebrow', kind),
    Tx('H2', title),
    Tx('Muted', 'Nova & the Static'),
  ])
const paused = () =>
  Row({ name: 'Audio Paused', width: 'fill_container', justifyContent: 'space_between' }, [
    Tx('Muted', 'Afterglow is paused'),
    Button('Resume track', 'ghost', { icon: 'play' }),
  ])
const list = (active = 0) =>
  Col(
    { name: 'Clip List', gap: 6, width: 'fill_container' },
    ROWS.map(([kind, title, source, icon], i) =>
      R(
        i === active ? 'Clip/List Row Active' : 'Clip/List Row',
        { width: 'fill_container' },
        {
          kind: { content: i === active ? 'NOW WATCHING' : kind },
          title: { content: title },
          source: { content: source },
          sourceIcon: { icon },
        },
      ),
    ),
  )
const screen = (name, surface, { meta = info(), rest = [paused(), list()] } = {}) =>
  ModalScreen(name, [top(), surface, meta, ...rest])
const unavailable = (title, desc) =>
  R(
    'Clip/Unavailable Mobile',
    { width: 'fill_container' },
    { title: { content: title }, desc: { content: desc } },
  )

export const clipPages = {
  clip: {
    title: 'Mobile / Clip',
    route: 'app /clip/[id] (modal, opened from Now playing)',
    context:
      'Pauses the track and plays the clip with its own sound. Clip sessions are separate from track play sessions; views never count as plays.',
    mobile: () => screen('Clip', R('Clip/Player Mobile', { width: 'fill_container' })),
    states: [
      ms('YouTube · before loading', () =>
        screen(
          'YouTube facade',
          R(
            'Clip/YouTube Facade Mobile',
            { width: 'fill_container' },
            { title: { content: 'Afterglow (Lyrics)' } },
          ),
          {
            meta: info('LYRIC VIDEO', 'Afterglow (Lyrics)'),
            rest: [paused(), list(1)],
          },
        ),
      ),
      ms('Loading', () =>
        screen('Loading', R('Clip/Player Loading Mobile', { width: 'fill_container' })),
      ),
      ms('Ended · resume track', () =>
        screen('Ended', R('Clip/Ended Mobile', { width: 'fill_container' }), { rest: [list()] }),
      ),
      ms('Unavailable', () =>
        screen(
          'Unavailable',
          unavailable('This clip is unavailable', 'It was removed from YouTube or taken down.'),
        ),
      ),
      ms('Playback failed', () =>
        screen(
          'Failed',
          unavailable('Couldn’t play this clip', 'Check your connection and try again.'),
          {
            rest: [
              Button('Try again', 'large-default', { icon: 'rotate-ccw', width: 'fill_container' }),
              paused(),
            ],
          },
        ),
      ),
    ],
  },
}
