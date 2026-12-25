import { motionReduced } from '@shared/lib/motion'
import type { PointerEvent } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  isMotionReduced,
  magneticHandlers,
  spotlightCardHandlers,
} from './landingInteractions'

vi.mock('@shared/lib/motion', () => ({ motionReduced: vi.fn(() => false) }))

let element: HTMLElement

function pointer(pointerType: string, clientX = 150, clientY = 60) {
  return {
    pointerType,
    clientX,
    clientY,
    currentTarget: element,
  } as unknown as PointerEvent<HTMLElement>
}

function style(property: string) {
  return element.style.getPropertyValue(property)
}

beforeEach(() => {
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: vi.fn(() => ({ matches: false })),
  })
  element = document.createElement('div')
  vi.spyOn(element, 'getBoundingClientRect').mockReturnValue({
    left: 100,
    top: 50,
    width: 200,
    height: 100,
  } as DOMRect)
})

afterEach(() => {
  vi.mocked(motionReduced).mockReturnValue(false)
  Reflect.deleteProperty(window, 'matchMedia')
  vi.restoreAllMocks()
})

describe('isMotionReduced', () => {
  it('reports full motion when matchMedia exists and motion is not reduced', () => {
    expect(isMotionReduced()).toBe(false)
  })

  it('passes through a reduced-motion preference', () => {
    vi.mocked(motionReduced).mockReturnValue(true)
    expect(isMotionReduced()).toBe(true)
  })

  it('treats a missing matchMedia as reduced motion', () => {
    Reflect.deleteProperty(window, 'matchMedia')
    expect(isMotionReduced()).toBe(true)
  })
})

describe('magneticHandlers', () => {
  it('pulls the element toward the mouse, less vertically', () => {
    magneticHandlers.onPointerMove(pointer('mouse'))
    expect([style('--mag-x'), style('--mag-y')]).toEqual(['-4.00px', '-4.16px'])
  })

  it('pulls the other way past the centre', () => {
    magneticHandlers.onPointerMove(pointer('mouse', 290, 140))
    expect([style('--mag-x'), style('--mag-y')]).toEqual(['7.20px', '4.16px'])
  })

  it('ignores touch and pen pointers', () => {
    magneticHandlers.onPointerMove(pointer('touch'))
    magneticHandlers.onPointerMove(pointer('pen'))
    expect([style('--mag-x'), style('--mag-y')]).toEqual(['', ''])
  })

  it('stays still when motion is reduced', () => {
    vi.mocked(motionReduced).mockReturnValue(true)
    magneticHandlers.onPointerMove(pointer('mouse'))
    expect([style('--mag-x'), style('--mag-y')]).toEqual(['', ''])
  })

  it('releases the pull when the pointer leaves', () => {
    magneticHandlers.onPointerMove(pointer('mouse'))
    magneticHandlers.onPointerLeave(pointer('mouse'))
    expect([style('--mag-x'), style('--mag-y')]).toEqual(['', ''])
  })
})

describe('spotlightCardHandlers', () => {
  it('moves the glow under the mouse and lights the card', () => {
    spotlightCardHandlers.onPointerMove(pointer('mouse', 175.25, 80.5))
    expect([style('--spot-x'), style('--spot-y')]).toEqual(['75.3px', '30.5px'])
    expect(element.dataset.lit).toBe('true')
  })

  it('ignores touch pointers', () => {
    spotlightCardHandlers.onPointerMove(pointer('touch'))
    expect(style('--spot-x')).toBe('')
    expect(element.dataset.lit).toBeUndefined()
  })

  it('stays dark when motion is reduced', () => {
    vi.mocked(motionReduced).mockReturnValue(true)
    spotlightCardHandlers.onPointerMove(pointer('mouse'))
    expect(style('--spot-x')).toBe('')
    expect(element.dataset.lit).toBeUndefined()
  })

  it('turns the glow off when the pointer leaves', () => {
    spotlightCardHandlers.onPointerMove(pointer('mouse'))
    spotlightCardHandlers.onPointerLeave(pointer('mouse'))
    expect(element.dataset.lit).toBeUndefined()
  })
})
