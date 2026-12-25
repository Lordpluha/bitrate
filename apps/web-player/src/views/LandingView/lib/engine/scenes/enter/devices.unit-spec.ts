import type { gsap } from 'gsap'
import { describe, expect, it, vi } from 'vitest'
import { enterDevices } from './devices'
import type { SceneEnterEnv } from './types'

const setup = (mob: boolean) => {
  const scene = document.createElement('section')
  scene.innerHTML = '<div class="phone"></div>'
  const fromTo = vi.fn()
  const env: SceneEnterEnv = {
    tl: { fromTo } as unknown as gsap.core.Timeline,
    scene,
    q: (selector) => scene.querySelectorAll(selector),
    mob,
    copy: {} as SceneEnterEnv['copy'],
    loop: vi.fn(),
  }
  return { env, fromTo, scene }
}

describe('enterDevices', () => {
  it('slides the phone in from the left on desktop', () => {
    const { env, fromTo, scene } = setup(false)
    enterDevices(env)
    expect(fromTo).toHaveBeenCalledTimes(1)
    const [targets, from, to, position] = fromTo.mock.calls[0] ?? []
    expect([...(targets as NodeListOf<Element>)]).toEqual([
      scene.querySelector('.phone'),
    ])
    expect(from).toEqual({ x: -120 })
    expect(to).toEqual({ x: 0, duration: 1.3, ease: 'expo.out' })
    expect(position).toBe(0.35)
  })

  it('adds nothing on the phone layout', () => {
    const { env, fromTo } = setup(true)
    enterDevices(env)
    expect(fromTo).not.toHaveBeenCalled()
  })
})
