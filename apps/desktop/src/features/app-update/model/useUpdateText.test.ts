import { act, createElement } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useLanguageStore } from '@/shared/i18n/useLanguageStore'
import { type UpdateState, useUpdateStore } from './useUpdateStore'
import { useUpdateText } from './useUpdateText'

vi.mock('@/shared/native/updateCommands', () => ({
  checkForUpdate: vi.fn(),
  downloadUpdate: vi.fn(),
  installUpdate: vi.fn(),
}))

type Latest = { text?: string | null }

const initial = useUpdateStore.getState()
const latest: Latest = {}

const Probe = () => {
  latest.text = useUpdateText()
  return null
}

let root: Root | undefined

/** Renders the hook for an update in `status`, with `progress` percent downloaded. */
const textFor = (status: UpdateState['status'], progress: number | null = null) => {
  act(() => useUpdateStore.setState({ status, progress }))
  if (!root) {
    root = createRoot(document.createElement('div'))
    act(() => root?.render(createElement(Probe)))
  }
  return latest.text
}

beforeEach(() => {
  Reflect.set(globalThis, 'IS_REACT_ACT_ENVIRONMENT', true)
  useLanguageStore.setState({ language: 'en' })
})

afterEach(() => {
  act(() => root?.unmount())
  root = undefined
  latest.text = undefined
  useUpdateStore.setState(initial, true)
})

describe('useUpdateText', () => {
  it('says nothing while no update is under way', () => {
    expect(textFor('idle')).toBeNull()
  })

  it.each([
    ['checking', 'Checking for updates…'],
    ['up-to-date', 'You have the latest version.'],
    ['check-failed', 'Could not check for updates. Try again later.'],
    ['available', 'It downloads only after you press Update.'],
    ['download-failed', 'The update could not be downloaded. Check your connection and try again.'],
    ['ready', 'Downloaded. Music stops while Bitrate restarts.'],
    ['installing', 'Installing… Your system may ask for an administrator password.'],
    ['install-failed', 'The update was not installed.'],
  ] as const)('describes the %s state', (status, text) => {
    expect(textFor(status)).toBe(text)
  })

  it('shows the downloaded percent once the size is known', () => {
    expect(textFor('downloading')).toBe('Downloading…')
    expect(textFor('downloading', 40)).toBe('Downloading… 40%')
  })

  it('follows the store as the update moves on', () => {
    expect(textFor('available')).toBe('It downloads only after you press Update.')
    expect(textFor('ready')).toBe('Downloaded. Music stops while Bitrate restarts.')
  })
})
