// Settings rows for recommendations: the "Your taste" tile (opens the taste picker) and Autoplay.
import { Button, R, SettingRow, Switch } from '../../ui.mjs'

/** Rows of the "Your taste" tile; `status` is the picker status: DONE, or SKIPPED / PENDING. */
export const tasteRows = (status = 'DONE') =>
  status === 'DONE'
    ? [
        SettingRow(
          'Edit your taste',
          '5 genres · 12 artists. Your picks shape Made For You, radio and autoplay.',
          Button('Edit', 'outline', { icon: 'sliders-horizontal' }),
        ),
      ]
    : [
        SettingRow(
          'Pick your taste',
          'You skipped this after sign-up. Pick genres and artists to start your recommendations.',
          Button('Pick', 'default', { icon: 'sparkles' }),
        ),
      ]
/** The existing `autoplay` account setting, shown in the Playback tile. */
export const autoplayRow = (on = true) =>
  SettingRow('Autoplay', 'When your queue ends, keep playing similar tracks.', Switch('', on))
/** The toast after saving the picker opened from Settings. */
export const tasteSavedToast = (mobile) =>
  R('Toast/Success', mobile ? { width: 'fill_container' } : {}, {
    title: { content: 'Your taste is saved' },
    desc: { content: 'Your next recommendations use your new picks.' },
  })
