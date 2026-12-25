import { act, createElement } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { useLanguageStore } from '@/shared/i18n/useLanguageStore'
import { useCollectionSummary } from './useCollectionSummary'

type Summarize = ReturnType<typeof useCollectionSummary>

let summarize: Summarize | undefined
let root: Root | undefined

const Probe = () => {
  summarize = useCollectionSummary()
  return null
}

const renderSummary = (): Summarize => {
  root = createRoot(document.createElement('div'))
  act(() => root?.render(createElement(Probe)))
  if (!summarize) throw new Error('useCollectionSummary did not render')
  return summarize
}

beforeEach(() => {
  Reflect.set(globalThis, 'IS_REACT_ACT_ENVIRONMENT', true)
  useLanguageStore.setState({ language: 'en' })
})

afterEach(() => {
  act(() => root?.unmount())
  root = undefined
  summarize = undefined
})

describe('useCollectionSummary', () => {
  it('counts an empty collection without a duration', () => {
    expect(renderSummary()([])).toBe('0 songs')
  })

  it('uses the singular for one song and adds its minutes', () => {
    expect(renderSummary()([{ duration: 180 }])).toBe('1 song, 3 min')
  })

  it('sums every duration, treating missing ones as zero, and rounds to minutes', () => {
    const tracks = [{ duration: 100 }, { duration: null }, {}, { duration: 50 }]

    expect(renderSummary()(tracks)).toBe('4 songs, 3 min')
  })

  it('leaves out the minutes when the songs are shorter than half a minute', () => {
    expect(renderSummary()([{ duration: 20 }, { duration: 9 }])).toBe('2 songs')
  })

  it('leaves out the minutes when no song has a duration', () => {
    expect(renderSummary()([{ duration: null }])).toBe('1 song')
  })
})
