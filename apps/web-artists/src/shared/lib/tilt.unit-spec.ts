import type { PointerEvent } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { motionReduced } from './motion'
import { tiltHandlers } from './tilt'

vi.mock('./motion', () => ({ motionReduced: vi.fn(() => false) }))

const PROPERTIES = ['--tilt-x', '--tilt-y', '--shine-x', '--shine-y']

let element: HTMLElement

function pointer(pointerType: string, clientX = 150, clientY = 60) {
  return {
    pointerType,
    clientX,
    clientY,
    currentTarget: element,
  } as unknown as PointerEvent<HTMLElement>
}

function styles() {
  return PROPERTIES.map((property) => element.style.getPropertyValue(property))
}

beforeEach(() => {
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
  vi.restoreAllMocks()
})

describe('tiltHandlers.onPointerMove', () => {
  it('leans the element toward the mouse and moves its shine', () => {
    tiltHandlers.onPointerMove(pointer('mouse'))
    expect(styles()).toEqual(['5.60deg', '-3.50deg', '25.0%', '10.0%'])
  })

  it('leans the other way past the centre', () => {
    tiltHandlers.onPointerMove(pointer('mouse', 290, 140))
    expect(styles()).toEqual(['-5.60deg', '6.30deg', '95.0%', '90.0%'])
  })

  it('ignores touch and pen pointers', () => {
    tiltHandlers.onPointerMove(pointer('touch'))
    tiltHandlers.onPointerMove(pointer('pen'))
    expect(styles()).toEqual(['', '', '', ''])
  })

  it('stays still when motion is reduced', () => {
    vi.mocked(motionReduced).mockReturnValue(true)
    tiltHandlers.onPointerMove(pointer('mouse'))
    expect(styles()).toEqual(['', '', '', ''])
  })
})

describe('tiltHandlers.onPointerLeave', () => {
  it('clears every tilt and shine property', () => {
    tiltHandlers.onPointerMove(pointer('mouse'))
    tiltHandlers.onPointerLeave(pointer('mouse'))
    expect(styles()).toEqual(['', '', '', ''])
  })
})
