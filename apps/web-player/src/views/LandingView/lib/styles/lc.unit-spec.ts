import * as uiReact from '@bitrate/ui-react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { lc, lcList } from './lc'

vi.mock('@bitrate/ui-react', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@bitrate/ui-react')>()
  return { ...actual, cn: vi.fn(actual.cn) }
})

const words = (value: string) => value.split(' ')

describe('lc', () => {
  afterEach(() => {
    vi.mocked(uiReact.cn).mockClear()
  })

  it('keeps the marker class and adds the utilities of its rules', () => {
    const classes = words(lc('ulink'))

    expect(classes[0]).toBe('ulink')
    expect(classes).toContain('relative')
    expect(classes).toContain('no-underline')
  })

  it('adds no utilities of rules the element does not match', () => {
    const classes = words(lc('ulink'))

    expect(classes).not.toContain('fixed')
    expect(classes).not.toContain('pointer-events-none')
  })

  it('pulls in id rules without adding the #id as a class', () => {
    const classes = words(lc('#stage'))

    expect(classes).not.toContain('#stage')
    expect(classes).toContain('fixed')
    expect(classes).toContain('inset-0')
  })

  it('returns no surrounding whitespace when only an id is given', () => {
    const value = lc('#stage')

    expect(value).toBe(value.trim())
    expect(value.startsWith('fixed')).toBe(true)
  })

  it('returns an empty string for no markers and no extra', () => {
    expect(lc('')).toBe('')
  })

  it('treats runs of whitespace between markers as one separator', () => {
    const spaced = lc('ulink   hstats')

    expect(spaced).toBe(lc('ulink hstats'))
    expect(spaced.startsWith('ulink hstats ')).toBe(true)
  })

  it('ignores leading and trailing whitespace around markers', () => {
    expect(lc('  ulink ')).toBe(lc('ulink'))
  })

  it('lets the extra utilities win over the rule utilities', () => {
    const classes = words(lc('ulink', 'absolute'))

    expect(classes).toContain('absolute')
    expect(classes).not.toContain('relative')
  })

  it('reuses the merged result for the same markers and extra', () => {
    const first = lc('hstats ulink', 'mt-[3px]')
    const merges = vi.mocked(uiReact.cn).mock.calls.length

    expect(lc('hstats ulink', 'mt-[3px]')).toBe(first)
    expect(vi.mocked(uiReact.cn).mock.calls.length).toBe(merges)
  })
})

describe('lcList', () => {
  it('returns the same classes as a list', () => {
    expect(lcList('ulink', 'absolute')).toEqual(words(lc('ulink', 'absolute')))
  })

  it('returns an empty list for no markers', () => {
    expect(lcList('')).toEqual([])
  })

  it('never returns empty entries', () => {
    expect(lcList('#stage')).not.toContain('')
    expect(lcList('#stage')).toContain('fixed')
  })
})
