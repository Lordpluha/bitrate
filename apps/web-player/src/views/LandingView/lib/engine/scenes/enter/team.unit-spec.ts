import type { gsap } from 'gsap'
import { describe, expect, it, vi } from 'vitest'
import { enterTeam } from './team'
import type { SceneEnterEnv } from './types'

type Counter = { v: number }
type CountVars = {
  v: number
  duration: number
  ease: string
  onUpdate: () => void
}

const setup = (stats: string) => {
  const scene = document.createElement('section')
  scene.innerHTML = `<div class="stats">${stats}</div>`
  const to = vi.fn()
  const env: SceneEnterEnv = {
    tl: { to } as unknown as gsap.core.Timeline,
    scene,
    q: (selector) => scene.querySelectorAll(selector),
    mob: false,
    copy: {} as SceneEnterEnv['copy'],
    loop: vi.fn(),
  }
  const call = (i: number) => {
    const [target, vars, position] = to.mock.calls[i] ?? []
    return {
      target: target as Counter,
      vars: vars as CountVars,
      position,
    }
  }
  return { env, to, scene, call }
}

describe('enterTeam', () => {
  it('counts every stat up from zero to its value', () => {
    const { env, to, call } = setup('<b data-v="42"></b><b data-v="7"></b>')
    enterTeam(env)
    expect(to).toHaveBeenCalledTimes(2)
    const first = call(0)
    expect(first.target).toEqual({ v: 0 })
    expect(first.vars).toMatchObject({
      v: 42,
      duration: 1.2,
      ease: 'power2.out',
    })
    expect(first.position).toBe(0.8)
    expect(call(1).vars.v).toBe(7)
  })

  it.each([
    ['missing', '<b></b>'],
    ['not a number', '<b data-v="many"></b>'],
  ])('counts to zero when the value is %s', (_, stats) => {
    const { env, call } = setup(stats)
    enterTeam(env)
    expect(call(0).vars.v).toBe(0)
  })

  it('shows the rounded running value on each update', () => {
    const { env, scene, call } = setup('<b data-v="42">42</b>')
    enterTeam(env)
    const { target, vars } = call(0)
    const stat = scene.querySelector('b')
    vars.onUpdate()
    expect(stat?.textContent).toBe('0')
    target.v = 17.6
    vars.onUpdate()
    expect(stat?.textContent).toBe('18')
  })

  it('adds nothing when the scene has no stats', () => {
    const { env, to } = setup('')
    enterTeam(env)
    expect(to).not.toHaveBeenCalled()
  })
})
