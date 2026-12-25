import { act, renderHook } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useSettingsStore } from '@/entities/Settings'

const setMaxStreamBitrate = vi.hoisted(() =>
  vi.fn<(kbps: number | null) => void>(),
)

vi.mock('@bitrate/player/engine', () => ({ setMaxStreamBitrate }))

import { useStreamQualityCap } from './useStreamQualityCap'

describe('useStreamQualityCap', () => {
  beforeEach(() => {
    setMaxStreamBitrate.mockReset()
    useSettingsStore.getState().reset()
  })

  it('caps the player at the bitrate of the chosen quality', () => {
    useSettingsStore.getState().setSetting('streamingQuality', 'Low')

    renderHook(() => useStreamQualityCap())

    expect(setMaxStreamBitrate).toHaveBeenLastCalledWith(128)
  })

  it('follows later changes of the quality setting', () => {
    useSettingsStore.getState().setSetting('streamingQuality', 'Low')
    renderHook(() => useStreamQualityCap())

    act(() => {
      useSettingsStore.getState().setSetting('streamingQuality', 'Normal')
    })
    expect(setMaxStreamBitrate).toHaveBeenLastCalledWith(192)

    act(() => {
      useSettingsStore.getState().setSetting('streamingQuality', 'High')
    })
    expect(setMaxStreamBitrate).toHaveBeenLastCalledWith(null)
  })
})
