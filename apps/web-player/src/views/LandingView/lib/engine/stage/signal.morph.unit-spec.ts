import { afterEach, describe, expect, it, vi } from 'vitest'
import { buildSignal, look, tokenColor } from './signal.fixture'
import { resetGsap, tweens, tweensOf } from './signal.gsap.fixture'

vi.mock('gsap', async () => {
  const { fakeGsap } = await import('./signal.gsap.fixture')
  return { gsap: fakeGsap }
})

afterEach(resetGsap)

/** A signal caught mid-morph from shape `a` to `b`. */
const midMorph = ({ a, b, mix }: { a: number; b: number; mix: number }) => {
  const s = buildSignal()
  s.setUniform({ name: 'uA', value: a })
  s.setUniform({ name: 'uB', value: b })
  s.setUniform({ name: 'uMix', value: mix })
  const mixTweens = () => {
    const target = s.surfMat.uniforms.uMix
    return target ? tweensOf({ target }) : []
  }
  return { ...s, mixTweens }
}

describe('createSignal.morphTo: shape', () => {
  it('starts a fresh morph from a settled shape, a little slower than the move', () => {
    const s = midMorph({ a: 0, b: 1, mix: 1 })
    s.api.morphTo(look({ shape: 2 }), 2)
    expect(s.uniform({ name: 'uA' })).toBe(1)
    expect(s.uniform({ name: 'uB' })).toBe(2)
    expect(s.uniform({ name: 'uMix' })).toBe(0)
    const [vars] = s.mixTweens()
    expect(vars).toMatchObject({ value: 1, overwrite: true })
    expect(vars?.duration).toBeCloseTo(2 * 1.15)
    expect(s.mixTweens()).toHaveLength(1)
  })

  it('runs an unfinished morph backwards and then settles on where it came from', () => {
    const s = midMorph({ a: 0, b: 2, mix: 0.5 })
    s.api.morphTo(look({ shape: 0 }), 2)
    const [vars] = s.mixTweens()
    expect(vars).toMatchObject({ value: 0, overwrite: true })
    expect(vars?.duration).toBeCloseTo(2 * 1.15 * 0.5)
    expect(s.uniform({ name: 'uB' })).toBe(2)
    vars?.onComplete?.()
    expect(s.uniform({ name: 'uB' })).toBe(0)
    expect(s.uniform({ name: 'uMix' })).toBe(1)
  })

  it('never reverses faster than the shortest leg', () => {
    const s = midMorph({ a: 0, b: 2, mix: 0.05 })
    s.api.morphTo(look({ shape: 0 }), 2)
    expect(s.mixTweens()[0]?.duration).toBe(0.35)
  })

  it('finishes the remaining part of a morph already heading to the target', () => {
    const s = midMorph({ a: 0, b: 2, mix: 0.4 })
    s.api.morphTo(look({ shape: 2 }), 2)
    const [vars] = s.mixTweens()
    expect(vars).toMatchObject({ value: 1, overwrite: true })
    expect(vars?.duration).toBeCloseTo(2 * 1.15 * 0.6)
    expect(s.uniform({ name: 'uB' })).toBe(2)
  })

  it('never resumes faster than the shortest leg', () => {
    const s = midMorph({ a: 0, b: 2, mix: 0.95 })
    s.api.morphTo(look({ shape: 2 }), 2)
    expect(s.mixTweens()[0]?.duration).toBe(0.35)
  })

  it('leaves a shape already settled on the target alone', () => {
    const s = midMorph({ a: 0, b: 2, mix: 1 })
    s.api.morphTo(look({ shape: 2 }), 2)
    expect(s.mixTweens()).toEqual([])
    expect(s.uniform({ name: 'uMix' })).toBe(1)
  })

  it('settles an unfinished morph quickly, then morphs on to a third shape', () => {
    const s = midMorph({ a: 0, b: 2, mix: 0.25 })
    s.api.morphTo(look({ shape: 4 }), 2)
    const [settle] = s.mixTweens()
    expect(settle).toMatchObject({ value: 1, overwrite: true })
    expect(settle?.duration).toBeCloseTo(0.4 * 0.75)
    expect(s.uniform({ name: 'uB' })).toBe(2)
    settle?.onComplete?.()
    expect(s.uniform({ name: 'uA' })).toBe(2)
    expect(s.uniform({ name: 'uB' })).toBe(4)
    expect(s.uniform({ name: 'uMix' })).toBe(0)
    expect(s.mixTweens()[1]?.duration).toBeCloseTo(2 * 1.15)
  })
})

describe('createSignal.morphTo: twist, noise and palette', () => {
  it('eases twist, noise amplitude and the three colours to the look over the move', () => {
    const s = buildSignal()
    const L = look({ twist: 0.7, amp: 0.45 })
    s.api.morphTo(L, 3)
    const u = s.surfMat.uniforms
    const twist = u.uTwist ? tweensOf({ target: u.uTwist }) : []
    expect(twist).toEqual([{ value: 0.7, duration: 3, overwrite: 'auto' }])
    const amp = tweens.find((t) => 'amp' in t.vars)
    expect(amp?.vars).toEqual({ amp: 0.45, duration: 3, overwrite: 'auto' })
    const colours = [u.uCa, u.uCb, u.uCc].map((c) =>
      c ? tweensOf({ target: c.value }) : [],
    )
    L.c.forEach((token, n) => {
      const { r, g, b } = tokenColor(token)
      expect(colours[n]).toEqual([{ r, g, b, duration: 3, overwrite: 'auto' }])
    })
  })

  it('feeds the eased noise amplitude to the shader on the next frame', () => {
    const s = buildSignal()
    s.api.morphTo(look({ amp: 0.45 }), 3)
    const amp = tweens.find((t) => 'amp' in t.vars)?.target
    if (!amp || !('amp' in amp)) throw new Error('no amplitude tween')
    Object.assign(amp, { amp: 0.33 })
    s.api.frame(0, { nx: 0, ny: 0, listen: () => undefined })
    expect(s.uniform({ name: 'uAmp' })).toBe(0.33)
  })
})
