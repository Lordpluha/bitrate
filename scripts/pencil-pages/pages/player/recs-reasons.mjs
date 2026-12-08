// "Why this?": the reason line on recommended items and the popover / sheet that explains it.
// Drawn as extra states of Home (Made For You) and Discovery.
import {
  CardRow,
  Col,
  Cover,
  Desktop,
  EmptyState,
  L,
  MHeader,
  Mobile,
  Panel,
  R,
  Row,
  SectionHeader,
  Tx,
  state,
} from '../../ui.mjs'
import { PICKS, card, explain, row } from './recs-reasons-parts.mjs'

const popover = (icon) => Panel(explain(icon, false), { width: 300, gap: 10 })

/* desktop Home with the Made For You rows; `open` is the item whose "Why this?" is open */
const homeDesk = (name, open) => {
  const explore = open === 'compass'
  const top = explore ? PICKS.slice(4, 7) : PICKS.slice(0, 4)
  const anchor = explore ? 2 : 0
  const rest = top.filter((_, i) => i !== anchor).slice(0, open ? 2 : 3)
  return Desktop(
    name,
    [
      Col({ gap: 4 }, [Tx('Eyebrow', 'MADE FOR MAYA'), Tx('H1', 'Good evening, Maya')]),
      SectionHeader(explore ? 'Fresh picks' : 'Made for you'),
      Row({ name: 'Picks', gap: 20, alignItems: 'start' }, [
        card(top[anchor]),
        open && popover(open),
        ...rest.map(card),
      ]),
      SectionHeader(explore ? 'Made for you' : 'Fresh picks'),
      CardRow((explore ? PICKS.slice(0, 4) : PICKS.slice(4, 7)).map(card)),
    ],
    { nowPlaying: true },
  )
}
const homeMob = (name, open) =>
  Mobile(name, [
    Tx('H2', 'Made for you'),
    ...(open ? PICKS.slice(0, 3) : PICKS).map(row),
    open &&
      L(
        {
          name: 'Sheet Slot',
          width: 'fill_container',
          height: 'fill_container',
          layout: 'vertical',
          justifyContent: 'end',
        },
        [
          R(
            'Surface/Sheet',
            { width: 'fill_container' },
            {
              content: L(
                { name: 'Sheet Content', layout: 'vertical', gap: 10, width: 'fill_container' },
                [
                  Row({ gap: 12, width: 'fill_container' }, [
                    Cover(open === 'compass' ? 'hero' : 'night', 48),
                    Col({ gap: 2, width: 'fill_container' }, [
                      Tx('Body Strong', open === 'compass' ? 'Velvet Coast' : 'Night Signal'),
                      Tx('Muted', open === 'compass' ? 'Static Bloom' : 'Mira Sol'),
                    ]),
                  ]),
                  ...explain(open, true),
                ],
              ),
            },
          ),
        ],
      ),
  ])
const newListener = () =>
  EmptyState(
    'Your recommendations are on the way',
    'Play a few tracks or pick genres and artists you like, and Made For You fills up.',
    'Pick your taste →',
    'sparkles',
    'Browse genres',
  )

export const REASON_STATES = {
  player: [
    state(
      'Made for you · reasons',
      () => homeDesk('Reasons'),
      () => homeMob('Reasons'),
    ),
    state(
      'Why this? · popover',
      () => homeDesk('Why this', 'history'),
      () => homeMob('Why this', 'history'),
    ),
    state(
      'Why this? · something new',
      () => homeDesk('Something new', 'compass'),
      () => homeMob('Something new', 'compass'),
    ),
    state(
      'Made for you · new listener',
      () =>
        Desktop('New listener', [Tx('H1', 'Good evening, Maya'), newListener()], {
          nowPlaying: true,
        }),
      () => Mobile('New listener', [newListener()]),
    ),
  ],
  discovery: [
    state(
      'Picked for you · reasons',
      () =>
        Desktop(
          'Discovery reasons',
          [
            Tx('H1', 'Discover'),
            SectionHeader('Picked for you'),
            CardRow(PICKS.slice(0, 5).map(card)),
            CardRow(PICKS.slice(5, 7).map(card)),
          ],
          {
            library: false,
          },
        ),
      () =>
        Mobile('Discovery reasons', [Tx('H4', 'Picked for you'), ...PICKS.map(row)], {
          tab: 'search',
          header: MHeader('Discover', { back: false, actions: ['sliders-horizontal'] }),
        }),
    ),
  ],
}
