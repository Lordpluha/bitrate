// "Similar tracks" for the playing track and the now-playing view while radio plays.
// Drawn as extra states of Home (now playing).
import { TRACKS } from '../../kit.mjs'
import {
  BigCover,
  Button,
  Col,
  Desktop,
  EmptyState,
  Ic,
  MHeader,
  Mobile,
  R,
  Row,
  SectionHeader,
  Tx,
  state,
} from '../../ui.mjs'
import { RADIO, skeleton, source } from './radio-parts.mjs'
import { mrows, songs } from './shared.mjs'

/* now playing with the "Similar tracks" section beside (desktop) or under (phone) the player */
const npDesk = (name, right, src) =>
  Desktop(
    name,
    [
      Row({ width: 'fill_container', height: 'fill_container', gap: 40, alignItems: 'start' }, [
        Col({ width: 420, gap: 16 }, [
          BigCover('afterglow', 420),
          Row({ width: 'fill_container' }, [
            Col({ gap: 4, width: 'fill_container' }, [
              Tx('H1', 'Afterglow'),
              Tx('Muted', 'Nova & the Static'),
            ]),
            Ic('heart', 'Primary', 24),
          ]),
          Row({ gap: 8 }, [Button('Start radio', 'outline', { icon: 'radio' })]),
        ]),
        Col({ width: 'fill_container', gap: 14 }, [
          src && Tx('Eyebrow', 'PLAYING FROM'),
          src && source(src),
          SectionHeader('Similar tracks', 'Start radio'),
          ...right,
        ]),
      ]),
    ],
    { library: false },
  )
const npMob = (name, below, src) =>
  Mobile(
    name,
    [
      BigCover('afterglow', 240),
      Row({ width: 'fill_container' }, [
        Col({ gap: 4, width: 'fill_container' }, [
          Tx('H2', 'Afterglow'),
          Tx('Muted', 'Nova & the Static'),
        ]),
        Ic('heart', 'Primary', 24),
      ]),
      R('Seek Bar'),
      R('Transport'),
      src && source(src),
      Tx('H4', 'Similar tracks'),
      ...below,
    ],
    {
      height: 1160,
      header: MHeader(src ? 'Radio · Afterglow' : 'Now playing', {
        backIcon: 'chevron-down',
        actions: ['ellipsis'],
      }),
    },
  )
const startRadio = () =>
  Button('Start radio', 'outline', { icon: 'radio', width: 'fill_container' })
const noSimilar = () =>
  EmptyState(
    'No similar tracks yet',
    'When more people play this track, similar ones show up here.',
    null,
    'radio',
  )

export const SIMILAR_STATES = [
  state(
    'Similar tracks',
    () => npDesk('Similar tracks', [songs(TRACKS.slice(1, 7))]),
    () => npMob('Similar tracks', [...mrows(TRACKS.slice(1, 4)), startRadio()]),
  ),
  state(
    'Now playing · radio',
    () => npDesk('Radio', [songs(TRACKS.slice(1, 5))], RADIO),
    () => npMob('Radio', mrows(TRACKS.slice(1, 3)), RADIO),
  ),
  state(
    'Similar tracks · loading',
    () => npDesk('Similar loading', [skeleton(false, 6)]),
    () => npMob('Similar loading', [skeleton(true, 3)]),
  ),
  state(
    'Similar tracks · none',
    () => npDesk('No similar', [noSimilar()]),
    () => npMob('No similar', [noSimilar()]),
  ),
]
