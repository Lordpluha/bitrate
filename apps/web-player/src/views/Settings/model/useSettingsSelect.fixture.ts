import { renderHook } from '@testing-library/react'
import { vi } from 'vitest'
import { useSettingsSelect } from './useSettingsSelect'

type SettingsSelect = ReturnType<typeof useSettingsSelect>
export type TriggerKeyEvent = Parameters<
  SettingsSelect['handleTriggerKeyDown']
>[0]
export type ListboxKeyEvent = Parameters<
  SettingsSelect['handleListboxKeyDown']
>[0]

type FrameCallback = (time: number) => void

/** Queues requestAnimationFrame callbacks so a test decides when they run. */
export const stubAnimationFrames = () => {
  const queue: FrameCallback[] = []
  vi.stubGlobal('requestAnimationFrame', (callback: FrameCallback) => {
    queue.push(callback)
    return queue.length
  })
  return {
    flush: () => {
      for (const callback of queue.splice(0)) callback(0)
    },
    pending: () => queue.length,
  }
}

type KeyEventOptions = { key: string }

export const keyEvent = ({ key }: KeyEventOptions) => ({
  key,
  preventDefault: vi.fn<() => void>(),
})

export const asTriggerEvent = (event: ReturnType<typeof keyEvent>) =>
  event as unknown as TriggerKeyEvent

export const asListboxEvent = (event: ReturnType<typeof keyEvent>) =>
  event as unknown as ListboxKeyEvent

export const focusableButton = () => {
  const button = document.createElement('button')
  const focus = vi.spyOn(button, 'focus')
  return { button, focus }
}

type RenderOptions = { optionCount?: number; selectedIndex?: number }

export const renderSettingsSelect = ({
  optionCount = 3,
  selectedIndex = 1,
}: RenderOptions = {}) =>
  renderHook(() => useSettingsSelect({ optionCount, selectedIndex }))
