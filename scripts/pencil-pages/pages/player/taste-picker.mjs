// Web-player page spec: the taste picker (recommendations stage 2 cold start).
import { EmptyState, ErrorState, state, fitStates } from '../../ui.mjs'
import {
  ALL,
  SETTINGS,
  loadingArtists,
  loadingBody,
  screen,
  toast,
} from './taste-picker-screen.mjs'

const pair = (label, o) =>
  state(
    label,
    () => screen(false, label, o),
    () => screen(true, label, o),
  )

export const tastePickerPages = {
  'taste-picker': {
    title: 'Taste picker',
    route: 'planned — after sign-up (skippable) and Settings → Your taste',
    context:
      'Cold start: pick up to 10 genres and 30 artists; genres re-filter the artists; saving follows the picked artists. Status PENDING / DONE / SKIPPED. No not-found state: the screen has no id to miss.',
    desktop: () => screen(false, 'Taste picker'),
    mobile: () => screen(true, 'Taste picker'),
    states: [
      pair('Nothing picked yet', {
        genres: [],
        artists: [],
        bar: {
          summary: 'Nothing picked yet',
          hint: 'Pick at least one genre or artist, or skip.',
          primaryVariant: 'secondary',
        },
      }),
      pair('Artists updating', {
        artistsBody: loadingArtists,
        bar: { busy: 'Updating artists' },
      }),
      pair('No matching artists', {
        genres: [11],
        artists: [],
        artistsBody: (mobile) => ({
          ...fitStates(
            [
              EmptyState(
                'No artists for these genres yet',
                'Try another genre, or continue with genres only.',
                null,
                'mic-vocal',
              ),
            ],
            mobile,
          )[0],
          /* the message sits in the section's own flow, not centred over the screen */
          height: 'fit_content',
          padding: [24, 0],
        }),
      }),
      pair('Genre limit reached', { genres: ALL(10), fullGenres: true }),
      pair('Artist limit reached', { artists: ALL(8), fullArtists: true }),
      pair('Saving', { bar: { busy: 'Saving', primary: 'Saving…', secondary: null } }),
      pair('Save failed', { toast }),
      pair('From Settings', { edit: true, ...SETTINGS }),
      pair('From Settings · saving', {
        edit: true,
        ...SETTINGS,
        bar: { busy: 'Saving', primary: 'Saving…', secondary: null },
      }),
      state(
        'Loading',
        () => screen(false, 'Loading', { body: loadingBody(false), bar: { busy: 'Loading' } }),
        () => screen(true, 'Loading', { body: loadingBody(true), bar: { busy: 'Loading' } }),
      ),
      ...['Empty catalogue', 'Error'].map((label) => {
        const msg = () =>
          label === 'Error'
            ? ErrorState(
                'Genres and artists could not be loaded',
                'Check your connection and try again. You can also skip and set your taste later in Settings.',
                'Try again',
                'triangle-alert',
                'Skip for now',
              )
            : EmptyState(
                'Nothing to pick from yet',
                'There are no genres or artists to choose from yet. Start listening, and set your taste later in Settings.',
                'Start listening →',
                'music',
              )
        return state(
          label,
          () => screen(false, label, { body: [msg()], noFooter: true, noSkip: true, height: 900 }),
          () => screen(true, label, { body: [msg()], noFooter: true, noSkip: true, height: 844 }),
        )
      }),
    ],
  },
}
