// Taste picker screens: intro, genre and artist sections, footer and the frame per device.
import { Alert, Button, Col, IconBtn, Logo, MHeader, R, Row, Spacer, Tx } from '../../ui.mjs'
import {
  ARTISTS,
  GENRES,
  artistTile,
  bar,
  desktopFrame,
  genreTile,
  grid,
  mobileFrame,
  pickedKind,
  sectionHead,
} from './taste-picker-parts.mjs'

const ONBOARD = { genres: [0, 1, 4], artists: [0, 1, 3, 6] }
export const SETTINGS = { genres: [0, 1, 2, 4, 10], artists: [0, 1, 2, 3, 6, 9] }
export const ALL = (n) => Array.from({ length: n }, (_, i) => i)

const intro = (mobile, edit) =>
  Col({ name: 'Intro', gap: 8, width: 'fill_container' }, [
    Tx('Eyebrow', 'YOUR TASTE'),
    Tx(mobile ? 'H2' : 'H1', edit ? 'Edit your taste' : 'What do you like to listen to?', {
      wrap: true,
    }),
    Tx(
      'Paragraph',
      edit
        ? 'Your picks shape Made For You, radio and autoplay. Changes apply to your next recommendations.'
        : 'Pick a few genres and artists to start your recommendations. You can change them any time in Settings.',
      { wrap: true },
    ),
  ])
/**
 * The picker body. `o.genres` / `o.artists` are the picked indices; `full` marks a limit as reached;
 * `artistsBody` replaces the artist grid (loading or empty after a genre change).
 */
const body = (mobile, o = {}) => {
  const g = o.genres ?? ONBOARD.genres
  const a = o.artists ?? ONBOARD.artists
  const genres = mobile ? GENRES.slice(0, 8) : GENRES
  const artists = mobile ? ARTISTS.slice(0, 9) : ARTISTS.slice(0, 8)
  const gk = pickedKind(g, o.fullGenres)
  const ak = pickedKind(a, o.fullArtists)
  return [
    intro(mobile, o.edit),
    Col({ name: 'Genres', gap: 14, width: 'fill_container' }, [
      sectionHead(
        'Genres',
        `${o.fullGenres ? 10 : g.length} of 10`,
        mobile ? null : 'Pick up to 10',
      ),
      o.fullGenres && Alert('You picked 10 genres', 'Unselect one to choose another.'),
      grid(genres, mobile ? 2 : 6, (it, i) => genreTile(it, gk(i), mobile ? 171 : null), 16),
      Tx('Link', 'Show all 40 genres'),
    ]),
    Col({ name: 'Artists', gap: 14, width: 'fill_container' }, [
      sectionHead(
        'Artists',
        `${o.fullArtists ? 30 : a.length} of 30`,
        mobile ? null : 'Matching your genres · we follow the artists you pick',
      ),
      o.fullArtists && Alert('You picked 30 artists', 'Unselect one to choose another.'),
      o.artistsBody?.(mobile) ??
        grid(
          artists,
          mobile ? 3 : 8,
          (it, i) => artistTile(it, ak(i), mobile ? 108 : null),
          mobile ? 17 : 18,
        ),
      !o.artistsBody && Tx('Link', 'Show more artists'),
    ]),
  ]
}
const summary = (o = {}) => {
  const g = o.fullGenres ? 10 : (o.genres ?? ONBOARD.genres).length
  const a = o.fullArtists ? 30 : (o.artists ?? ONBOARD.artists).length
  return `${g} genres · ${a} artists`
}
const footer = (mobile, o = {}) =>
  bar(mobile, {
    summary: summary(o),
    hint: o.edit ? 'Artists you add are followed.' : 'We follow the artists you pick.',
    ...(o.edit ? { primary: 'Save changes', secondary: 'Cancel' } : {}),
    ...o.bar,
  })
const settingsTop = () =>
  Row({ gap: 8 }, [IconBtn('arrow-left'), Tx('Body Strong', 'Settings'), Spacer()])
export const screen = (mobile, name, o = {}) =>
  mobile
    ? mobileFrame(name, {
        header: o.edit
          ? MHeader('Your taste')
          : Row({ name: 'Head', width: 'fill_container', padding: [8, 16] }, [
              Logo(),
              Spacer(),
              !o.noSkip && Button('Skip', 'ghost'),
            ]),
        body: o.body ?? [...body(true, o), o.toast?.(true)],
        footer: o.noFooter ? null : footer(true, o),
        height: o.height,
      })
    : desktopFrame(name, {
        top: o.edit
          ? settingsTop()
          : Row({ width: 'fill_container' }, [
              Logo(),
              Spacer(),
              !o.noSkip && Button('Skip for now', 'ghost'),
            ]),
        body: o.body ?? [...body(false, o), o.toast?.(false)],
        footer: o.noFooter ? null : footer(false, o),
        height: o.height,
      })
export const toast = (mobile) =>
  R('Toast/Error', mobile ? { width: 'fill_container' } : {}, {
    title: { content: 'Your taste was not saved' },
    desc: { content: 'Check your connection and try again.' },
    action: { content: 'Retry' },
  })
export const loadingArtists = (mobile) =>
  Row(
    { name: 'Skeleton Artists', gap: 16, width: 'fill_container' },
    Array.from({ length: mobile ? 2 : 6 }, () => R('Skeleton/Artist Card')),
  )
export const loadingBody = (mobile) => [
  intro(mobile),
  Col({ name: 'Genres', gap: 14, width: 'fill_container' }, [
    sectionHead('Genres'),
    grid(
      ALL(mobile ? 6 : 12),
      mobile ? 2 : 6,
      () => R('Skeleton/Genre Tile', mobile ? { width: 171 } : {}),
      16,
    ),
  ]),
  Col({ name: 'Artists', gap: 14, width: 'fill_container' }, [
    sectionHead('Artists'),
    loadingArtists(mobile),
  ]),
]
