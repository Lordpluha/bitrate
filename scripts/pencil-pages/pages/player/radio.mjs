// Radio and autoplay in the queue: the play source, loading, unavailable and queue-ended states.
// "Start radio" itself sits in the track context menu (pages-context-menu.mjs); the now-playing
// side is in similar-tracks.mjs.
import { TRACKS } from '../../kit.mjs'
import {
  Button,
  Desktop,
  EmptyState,
  ErrorState,
  Fill,
  MHeader,
  Mobile,
  MobileTrack,
  R,
  Row,
  TrackTable,
  Tx,
  state,
} from '../../ui.mjs'
import { AUTO, RADIO, pill, skeleton, source } from './radio-parts.mjs'
import { mrows, pageTitle } from './shared.mjs'

const toast = (mobile) =>
  R('Toast/Success', mobile ? { width: 'fill_container' } : {}, {
    title: { content: 'Radio started' },
    desc: { content: 'Based on Afterglow · Nova & the Static' },
  })

/* the queue with a play source; `body` replaces the source's track list */
const queueDesk = (name, src, body, now = TRACKS[0]) =>
  Desktop(
    name,
    [
      pageTitle('Queue', Button('Clear queue', 'ghost')),
      Tx('H4', 'Now playing'),
      TrackTable([now]),
      source(src),
      ...body,
    ],
    { nowPlaying: true },
  )
const queueMob = (name, src, body, now = TRACKS[0]) =>
  Mobile(
    name,
    [Tx('Body Strong', 'Now playing'), MobileTrack(now[0], now[1], now[4]), source(src), ...body],
    { header: MHeader('Queue', { actions: ['trash-2'] }) },
  )
const queuePair = (label, src, desk, mob, now) =>
  state(
    label,
    () => queueDesk(label, src, desk(), now),
    () => queueMob(label, src, mob(), now),
  )
const unavailable = () =>
  ErrorState(
    "Radio isn't available for this track",
    "We can't find enough similar music for Afterglow yet. Try radio from another track.",
    'Try again',
    'radio',
    null,
  )
const queueEnded = () =>
  EmptyState(
    'Your queue has ended',
    'Turn on Autoplay to keep listening to tracks like the ones you played.',
    'Turn on autoplay',
    'infinity',
    'Find something to play',
  )

export const RADIO_STATES = [
  queuePair(
    'Radio',
    RADIO,
    () => [TrackTable(TRACKS.slice(1, 6), { playing: -1 }), pill('Syncing', 'Adding more tracks')],
    () => [...mrows(TRACKS.slice(1, 5)), pill('Syncing', 'Adding more tracks')],
  ),
  queuePair(
    'Radio loading',
    RADIO,
    () => [pill('Loading', 'Finding tracks like Afterglow'), skeleton(false)],
    () => [pill('Loading', 'Finding tracks like Afterglow'), skeleton(true)],
  ),
  queuePair(
    'Radio unavailable',
    RADIO,
    () => [unavailable()],
    () => [unavailable()],
  ),
  queuePair(
    'Radio started',
    RADIO,
    () => [
      TrackTable(TRACKS.slice(1, 4), { playing: -1 }),
      Fill([], { height: 'fill_container' }),
      Row({ width: 'fill_container', justifyContent: 'end' }, [toast(false)]),
    ],
    () => [...mrows(TRACKS.slice(1, 3)), Fill([], { height: 'fill_container' }), toast(true)],
  ),
  queuePair(
    'Autoplay',
    AUTO,
    () => [TrackTable(TRACKS.slice(5, 8), { playing: -1 }), pill('Syncing', 'Adding more tracks')],
    () => [...mrows(TRACKS.slice(5, 8)), pill('Syncing', 'Adding more tracks')],
    TRACKS[4],
  ),
  state(
    'Queue ended · autoplay off',
    () => Desktop('Queue ended', [Tx('H1', 'Queue'), queueEnded()], { nowPlaying: true }),
    () => Mobile('Queue ended', [queueEnded()], { header: MHeader('Queue') }),
  ),
]
