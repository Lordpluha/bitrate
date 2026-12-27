import { gsap } from 'gsap'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { enterRules } from './rules'
import type { SceneEnterEnv } from './types'

vi.mock('gsap', () => ({ gsap: { fromTo: vi.fn() } }))

type ToVars = {
  scaleY: () => number
  duration: number
  ease: string
  stagger: { each: number; repeat: number; yoyo: boolean }
}

const tween = { kind: 'bands' } as unknown as gsap.core.Tween

const setup = (mob: boolean) => {
  vi.mocked(gsap.fromTo).mockReturnValue(tween)
  const scene = document.createElement('section')
  scene.innerHTML = '<div id="bands"><i></i><i></i></div>'
  const loop = vi.fn()
  const env: SceneEnterEnv = {
    tl: {} as gsap.core.Timeline,
    scene,
    q: (selector) => scene.querySelectorAll(selector),
    mob,
    copy: {} as SceneEnterEnv['copy'],
    loop,
  }
  return { env, loop, scene }
}

const toVars = () => vi.mocked(gsap.fromTo).mock.calls[0]?.[2] as ToVars

afterEach(() => {
  vi.restoreAllMocks()
  vi.mocked(gsap.fromTo).mockReset()
})

describe('enterRules', () => {
  it('keeps the bands dancing endlessly on desktop', () => {
    const { env, loop, scene } = setup(false)
    enterRules(env)
    expect(gsap.fromTo).toHaveBeenCalledTimes(1)
    const [targets, from] = vi.mocked(gsap.fromTo).mock.calls[0] ?? []
    expect([...(targets as NodeListOf<Element>)]).toEqual([
      ...scene.querySelectorAll('#bands i'),
    ])
    expect(from).toEqual({ scaleY: 0.1 })
    expect(toVars()).toMatchObject({
      duration: 0.5,
      ease: 'sine.inOut',
      stagger: { each: 0.05, repeat: -1, yoyo: true },
    })
    expect(loop).toHaveBeenCalledWith(tween)
  })

  it.each([
    [0, 0.25],
    [1, 1],
    [0.5, 0.625],
  ])('scales a band between 0.25 and 1 (random %s)', (random, height) => {
    vi.spyOn(Math, 'random').mockReturnValue(random)
    const { env } = setup(false)
    enterRules(env)
    expect(toVars().scaleY()).toBeCloseTo(height)
  })

  it('adds nothing on the phone layout', () => {
    const { env, loop } = setup(true)
    enterRules(env)
    expect(gsap.fromTo).not.toHaveBeenCalled()
    expect(loop).not.toHaveBeenCalled()
  })
})
