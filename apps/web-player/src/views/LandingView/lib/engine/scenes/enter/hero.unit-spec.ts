import type { gsap } from 'gsap'
import { describe, expect, it, vi } from 'vitest'
import { enterHero } from './hero'
import type { SceneEnterEnv } from './types'

const setup = (mob: boolean) => {
  const scene = document.createElement('section')
  scene.innerHTML = '<div id="heroWin"></div>'
  const to = vi.fn()
  const env: SceneEnterEnv = {
    tl: { to } as unknown as gsap.core.Timeline,
    scene,
    q: (selector) => scene.querySelectorAll(selector),
    mob,
    copy: {} as SceneEnterEnv['copy'],
    loop: vi.fn(),
  }
  return { env, to, scene }
}

describe('enterHero', () => {
  it('tilts the hero window towards the headline on desktop', () => {
    const { env, to, scene } = setup(false)
    enterHero(env)
    expect(to).toHaveBeenCalledTimes(1)
    const [targets, vars, position] = to.mock.calls[0] ?? []
    expect([...(targets as NodeListOf<Element>)]).toEqual([
      scene.querySelector('#heroWin'),
    ])
    expect(vars).toEqual({
      rotateY: -5,
      rotateX: 3,
      rotateZ: -0.5,
      duration: 1.4,
      ease: 'expo.out',
    })
    expect(position).toBe(0.9)
  })

  it('adds nothing on the phone layout', () => {
    const { env, to } = setup(true)
    enterHero(env)
    expect(to).not.toHaveBeenCalled()
  })
})
