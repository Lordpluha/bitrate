// "Why this?" pieces: the recommended items (one per reason kind) and the explanation content.
import { img } from '../../kit.mjs'
import { ART, Button, Col, Divider, Ic, R, Row, Tx } from '../../ui.mjs'

/* one item per reason the API sends; the last is the exploration flag */
export const PICKS = [
  ['Night Signal', 'Mira Sol', 'night', 'history', 'Because you listened to Afterglow'],
  ['Low Orbit', 'Kite Harbor', 'static', 'user-round-check', 'From Kite Harbor, whom you follow'],
  ['Echoes in Motion', 'Lumen Choir', 'echoes', 'tag', 'Because you like Dream pop'],
  ['Drift Control', 'Mira Sol', 'drift', 'users-round', '3 friends played this'],
  ['Glass Horizon', 'Nova & the Static', 'afterglow', 'sparkles', 'Fresh release'],
  ['Late Signal', 'Lumen Choir', 'echoes', 'trending-up', 'Popular on Bitrate'],
  ['Velvet Coast', 'Static Bloom', 'hero', 'compass', 'Something new for you'],
]
const WHY = {
  history: [
    'Because you listened to Afterglow',
    'People who play Afterglow often play Night Signal too.',
  ],
  compass: [
    'Something new for you',
    'Now and then we add music outside your usual listening, so your recommendations stay fresh.',
  ],
}
export const card = ([t, a, art, icon, why]) =>
  R(
    'Card/Recommended',
    { name: `Recommended / ${t}` },
    {
      cover: { fill: img(ART[art]) },
      title: { content: t },
      sub: { content: a },
      reasonIcon: { icon },
      reason: { content: why },
    },
  )
export const row = ([t, a, art, icon, why]) =>
  R(
    'Track Row/Recommended',
    { name: `Recommended / ${t}` },
    {
      cover: { fill: img(ART[art]) },
      title: { content: t },
      meta: { content: a },
      reasonIcon: { icon },
      reason: { content: why },
    },
  )
export const explain = (icon, mobile) => {
  const [title, body] = WHY[icon]
  return [
    Row({ gap: 8, width: 'fill_container' }, [
      Ic(icon, 'Primary', 18),
      Tx(mobile ? 'H4' : 'Body Strong', 'Why this?'),
    ]),
    Tx('Body Strong', title, { wrap: true }),
    Tx('Muted', body, { wrap: true }),
    Divider(),
    Col({ gap: 4, width: 'fill_container' }, [
      Button('Not interested', 'ghost', { icon: 'ban', width: 'fill_container' }),
      Button('Edit your taste', 'ghost', { icon: 'sliders-horizontal', width: 'fill_container' }),
    ]),
  ]
}
