// Native app (Android APK): the in-app update card over a screen, and the manual check in Profile.
import { Progress } from '../../kit.mjs'
import { Button, Col, MHeader, Panel, Row, Tx } from '../../ui.mjs'
import { AppScreen, ms } from './shell.mjs'

const TITLE = 'Bitrate 3.2.0 is available'

/** `action` is the next step; without one the update is working and cannot be postponed. */
const card = (text, action, extra) =>
  Panel(
    [
      Tx('H4', TITLE),
      Tx('Muted', text, { wrap: true }),
      extra,
      action &&
        Row({ name: 'Actions', gap: 8, alignItems: 'center' }, [
          Button(action),
          Button('Later', 'ghost'),
          Button("What's new", 'ghost'),
        ]),
    ],
    { width: 'fill_container' },
  )
const over = (name, ...args) => AppScreen(name, [card(...args)], { header: MHeader('Home') })

const profile = (name, text, button, title) =>
  AppScreen(
    name,
    [
      Col(
        { name: 'Updates', gap: 10, width: 'fill_container' },
        [
          title && Tx('H4', title),
          text && Tx('Muted', text, { wrap: true }),
          Button(button, title ? 'default' : 'secondary', { width: 'fill_container' }),
        ].filter(Boolean),
      ),
      Tx('Caption', 'Version 3.1.2'),
    ],
    { header: MHeader('Profile') },
  )

export const updatesPage = {
  updates: {
    title: 'Mobile / In-app updates',
    route: 'app: card above the island on every screen except Now playing; Profile has the check',
    context:
      'Android APK only. Same flow as the desktop app: offered at launch, downloads after Update, Install opens the Android installer.',
    mobile: () => over('Available', 'It downloads only after you press Update.', 'Update'),
    states: [
      ms('Downloading', () => over('Downloading', 'Downloading… 60%', null, Progress())),
      ms('Download failed', () =>
        over(
          'Download failed',
          'The update could not be downloaded. Check your connection and try again.',
          'Try again',
        ),
      ),
      ms('Ready to install', () =>
        over('Ready', 'Downloaded. Music stops while Bitrate updates.', 'Install'),
      ),
      ms('Installing', () => over('Installing', 'Confirm the installation in the Android window.')),
      ms('Install failed', () =>
        over('Install failed', 'The update was not installed.', 'Try again'),
      ),
      ms('Profile: check', () => profile('Profile check', null, 'Check for updates')),
      ms('Profile: checking', () =>
        profile('Profile checking', 'Checking for updates…', 'Check for updates'),
      ),
      ms('Profile: up to date', () =>
        profile('Profile up to date', 'You have the latest version.', 'Check for updates'),
      ),
      ms('Profile: check failed', () =>
        profile(
          'Profile check failed',
          'Could not check for updates. Try again later.',
          'Check for updates',
        ),
      ),
      ms('Profile: available', () =>
        profile('Profile available', 'It downloads only after you press Update.', 'Update', TITLE),
      ),
    ],
  },
}
