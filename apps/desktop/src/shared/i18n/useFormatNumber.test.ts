import { act, createElement } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { type NumberNotation, useFormatNumber } from './useFormatNumber'
import { useLanguageStore } from './useLanguageStore'

type Format = (value: number) => string

const latest: { format?: Format } = {}

const Probe = ({ notation }: { notation?: NumberNotation }) => {
  latest.format = useFormatNumber(notation)
  return null
}

let root: Root | undefined

/** Renders (or re-renders) the hook and formats `value` with what it returns. */
const format = (value: number, notation?: NumberNotation) => {
  if (!root) root = createRoot(document.createElement('div'))
  act(() => root?.render(createElement(Probe, { notation })))
  return latest.format?.(value)
}

beforeEach(() => {
  Reflect.set(globalThis, 'IS_REACT_ACT_ENVIRONMENT', true)
  useLanguageStore.setState({ language: 'en' })
})

afterEach(() => {
  act(() => root?.unmount())
  root = undefined
  latest.format = undefined
})

describe('useFormatNumber', () => {
  it('groups digits in full by default', () => {
    expect(format(1_284_503)).toBe('1,284,503')
  })

  it('abbreviates large counts to one decimal in compact notation', () => {
    expect(format(9_840_000, 'compact')).toBe('9.8M')
  })

  it('switches notation when the caller changes it', () => {
    expect(format(9_840_000)).toBe('9,840,000')
    expect(format(9_840_000, 'compact')).toBe('9.8M')
  })

  it('uses the interface language grouping', () => {
    act(() => useLanguageStore.setState({ language: 'uk' }))
    expect(format(1_284_503)).toMatch(/^1\s284\s503$/)
  })

  it('follows a language change after the first render', () => {
    expect(format(1_284_503)).toBe('1,284,503')
    act(() => useLanguageStore.setState({ language: 'pl' }))
    expect(format(1_284_503)).toMatch(/^1\s284\s503$/)
  })
})
