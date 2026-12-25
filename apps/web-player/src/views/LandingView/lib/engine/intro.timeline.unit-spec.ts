import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { playIntro } from './intro'
import {
  addLogo,
  findCall,
  gsapLog,
  installSvgGeometry,
  introContext,
  LEN,
} from './intro.fixture'

vi.mock('gsap', async () => {
  const { fakeGsap } = await import('./intro.fixture')
  return { gsap: fakeGsap }
})

let undo: () => void
let svg: SVGSVGElement

beforeEach(() => {
  undo = installSvgGeometry()
  addLogo()
  const { ctx, el } = introContext()
  void playIntro(ctx)
  const drawn = el.querySelector('svg')
  if (!drawn) throw new Error('no svg drawn')
  svg = drawn
})

afterEach(() => {
  undo()
})

describe('drawLogo timeline', () => {
  const part = (selector: string) => svg.querySelector(selector)

  it('shows the mark and fades the pen head in and out', () => {
    expect(findCall({ method: 'tl.set', target: part(':scope > g') })).toEqual(
      expect.objectContaining({ vars: { opacity: 1 }, position: 0 }),
    )
    const head = gsapLog.calls.filter(
      (c) => c.method === 'tl.to' && c.target === part('circle'),
    )
    expect(head.map((c) => [c.vars, c.position])).toEqual([
      [{ attr: { opacity: 0.8 }, duration: 0.2 }, 0],
      [{ attr: { opacity: 0 }, duration: 0.25 }, 2.2],
    ])
  })

  it('runs the white outline once around the logo after the paint', () => {
    const trace = part('use[stroke="white"]')
    expect(findCall({ method: 'tl.set', target: trace })).toEqual(
      expect.objectContaining({ vars: { attr: { opacity: 0 } }, position: 0 }),
    )
    const run = findCall({ method: 'tl.fromTo', target: trace })
    expect(run.vars).toEqual({ attr: { opacity: 1 }, strokeDashoffset: 0 })
    expect(run.to).toEqual({
      strokeDashoffset: -LEN.logo * 1.12,
      duration: 0.9,
      ease: 'power1.inOut',
      immediateRender: false,
    })
    expect(run.position).toBe(2.45)
    expect(findCall({ method: 'tl.to', target: trace })).toEqual(
      expect.objectContaining({
        vars: { attr: { opacity: 0 }, duration: 0.2 },
        position: 3.25,
      }),
    )
  })
})
