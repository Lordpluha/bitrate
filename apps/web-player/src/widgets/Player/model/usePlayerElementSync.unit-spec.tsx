import type {
  BitratePlayerElement,
  BitratePlayerRepeatMode,
} from '@bitrate/player/contract'
import { renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

type Translate = (key: string, params?: Record<string, unknown>) => string
type FakeElement = Partial<BitratePlayerElement>

const h = vi.hoisted(() => ({
  state: { element: null as FakeElement | null },
  t: { current: ((key: string) => key) as Translate },
}))

vi.mock('@entities/Player', () => ({
  usePlayerElementStore: <T,>(selector: (state: typeof h.state) => T) =>
    selector(h.state),
}))
vi.mock('@/shared/i18n', () => ({ useI18n: () => ({ t: h.t.current }) }))

import { usePlayerElementSync } from './usePlayerElementSync'

const withParams: Translate = (key, params) =>
  params ? `${key} ${JSON.stringify(params)}` : key

const actions = {
  onNext: vi.fn(),
  onPrevious: vi.fn(),
  onRepeatToggle: vi.fn(),
  onShuffleToggle: vi.fn(),
}

type Props = typeof actions & {
  artist: string
  coverUrl: string
  isShuffled: boolean
  repeatMode: BitratePlayerRepeatMode
  title: string
}

const baseProps: Props = {
  artist: 'Artist',
  coverUrl: 'cover.png',
  isShuffled: true,
  repeatMode: 'all',
  title: 'Song',
  ...actions,
}

const renderSync = (props: Props = baseProps) =>
  renderHook((p: Props) => usePlayerElementSync(p), { initialProps: props })

describe('usePlayerElementSync', () => {
  afterEach(() => {
    h.state.element = null
    h.t.current = (key) => key
  })

  it('does nothing while no element is mounted', () => {
    expect(() => renderSync()).not.toThrow()
  })

  it('hands the element the track, modes and actions', () => {
    const element: FakeElement = {}
    h.state.element = element
    renderSync()

    expect(element).toMatchObject({
      artist: 'Artist',
      coverUrl: 'cover.png',
      isShuffled: true,
      repeatMode: 'all',
      trackTitle: 'Song',
      ...actions,
    })
  })

  it('syncs once the element mounts and when the props change', () => {
    const { rerender } = renderSync()
    const element: FakeElement = {}
    h.state.element = element
    const onNext = vi.fn()
    rerender({ ...baseProps, onNext })

    expect(element.trackTitle).toBe('Song')
    expect(element.onNext).toBe(onNext)
    expect(element.labels?.next).toBe('player.next')

    rerender({ ...baseProps, onNext, title: 'Other', repeatMode: 'one' })
    expect(element.trackTitle).toBe('Other')
    expect(element.repeatMode).toBe('one')
  })

  it('translates every control label, including the formatted ones', () => {
    h.t.current = withParams
    const element: FakeElement = {}
    h.state.element = element
    renderSync()

    const labels = element.labels
    expect(labels).toMatchObject({
      disableShuffle: 'playlist.disableShuffle',
      enableShuffle: 'player.enableShuffle',
      mute: 'player.mute',
      next: 'player.next',
      openFloating: 'player.openFloating',
      openFull: 'player.openFull',
      openQueue: 'player.openQueue',
      previous: 'player.previous',
      quality: 'player.quality',
      qualityAuto: 'player.qualityAuto',
      repeat: {
        all: 'player.repeatOne',
        off: 'player.repeatPlaylist',
        one: 'player.disableRepeat',
      },
      seek: 'player.seek',
      unmute: 'player.unmute',
      volume: 'player.volume',
    })
    expect(labels?.pause?.('Song')).toBe('trackMenu.pause')
    expect(labels?.play?.('Song')).toBe('trackMenu.play')
    expect(labels?.qualityOption?.(320)).toBe(
      'player.qualityOption {"kbps":320}',
    )
    expect(labels?.seekValue?.('0:10', '3:00')).toBe(
      'player.seekValue {"elapsed":"0:10","total":"3:00"}',
    )
    expect(labels?.volumeValue?.(40)).toBe('player.volumeValue {"percent":40}')
  })

  it('retranslates the labels when the locale changes', () => {
    const element: FakeElement = {}
    h.state.element = element
    const { rerender } = renderSync()

    h.t.current = (key) => `uk:${key}`
    rerender(baseProps)

    expect(element.labels?.next).toBe('uk:player.next')
  })
})
