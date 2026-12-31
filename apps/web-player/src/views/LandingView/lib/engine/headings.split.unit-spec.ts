import { afterEach, describe, expect, it } from 'vitest'
import { mountHeadingsHarness, words } from './headings.fixture'

let teardown = () => {}
afterEach(() => teardown())

/** Mounts one headline line and returns its direct span after the split. */
const splitLine = (inner: string) => {
  const h = mountHeadingsHarness(
    `<div class="line"><span>${inner}</span></div>`,
  )
  teardown = h.teardown
  const span = h.root.querySelector('.line > span')
  if (!span) throw new Error('line span missing')
  return span
}

describe('mountHeadings: splitting headline text', () => {
  it('turns every word into an unbreakable span of per-character spans', () => {
    const span = splitLine('Hi yo')
    expect(words(span)).toEqual(['Hi', 'yo'])
    const word = span.querySelector(':scope > span')
    expect(word).toBeInstanceOf(HTMLElement)
    if (!(word instanceof HTMLElement)) return
    expect(word.style.display).toBe('inline-block')
    expect(word.style.whiteSpace).toBe('nowrap')
    expect([...word.children].map((c) => c.textContent)).toEqual(['H', 'i'])
    for (const c of word.children)
      expect(c.classList.contains('char')).toBe(true)
  })

  it('collapses any run of whitespace between words into one plain space', () => {
    const span = splitLine('a  \n b')
    expect(words(span)).toEqual(['a', 'b'])
    expect(span.textContent).toBe('a b')
    const spaces = [...span.childNodes].filter(
      (n) => n.nodeType === Node.TEXT_NODE,
    )
    expect(spaces.map((n) => n.textContent)).toEqual([' '])
  })

  it('makes no empty word for whitespace at the edges', () => {
    const span = splitLine(' go ')
    expect(words(span)).toEqual(['go'])
    expect(span.textContent).toBe(' go ')
    expect(span.querySelectorAll('.char')).toHaveLength(2)
  })

  it('splits text inside nested elements and keeps those elements', () => {
    const span = splitLine('Hey <b class="hl">you</b>')
    const bold = span.querySelector('b.hl')
    expect(bold).not.toBeNull()
    if (!bold) return
    expect(words(bold)).toEqual(['you'])
    expect(words(span)).toEqual(['Hey'])
    expect(span.textContent).toBe('Hey you')
  })

  it('leaves text outside headline lines untouched', () => {
    const h = mountHeadingsHarness(
      '<p><span>plain text</span></p><div class="line"><span>ok</span></div>',
    )
    teardown = h.teardown
    expect(h.root.querySelector('p')?.innerHTML).toBe('<span>plain text</span>')
    expect(h.root.querySelectorAll('.char')).toHaveLength(2)
  })
})
