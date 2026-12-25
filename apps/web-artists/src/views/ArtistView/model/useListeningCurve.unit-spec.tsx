import { act, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { isMotionReduced } from '../lib/landingInteractions'
import { listeningPath, SOUND_CURVE } from '../lib/listeningPreview'
import { useListeningCurve } from './useListeningCurve'

vi.mock('../lib/landingInteractions', () => ({
  isMotionReduced: vi.fn(() => false),
}))

type Props = {
  target: readonly number[]
  entered: boolean
  line?: boolean
  area?: boolean
}

function Chart({ target, entered, line = true, area = true }: Props) {
  const { lineRef, areaRef } = useListeningCurve(target, entered)
  return (
    <svg aria-hidden="true">
      <path data-testid="line" ref={line ? lineRef : undefined} />
      <path data-testid="area" ref={area ? areaRef : undefined} />
    </svg>
  )
}

const FLAT = SOUND_CURVE.map(() => 0.2)
const HIGH = SOUND_CURVE.map(() => 0.9)
const START = 1000

let frames: FrameRequestCallback[]
let requested = 0
const cancel = vi.fn()

const lineD = () => screen.getByTestId('line').getAttribute('d')
const areaD = () => screen.getByTestId('area').getAttribute('d')
const areaOf = (curve: readonly number[]) =>
  `${listeningPath(curve)} L600,220 L0,220 Z`
const blend = (from: readonly number[], to: readonly number[], eased: number) =>
  to.map((value, index) => from[index] + (value - from[index]) * eased)

function runFrame(now: number) {
  const next = frames.shift()
  if (!next) throw new Error('No animation frame was requested')
  act(() => next(now))
}

beforeEach(() => {
  frames = []
  requested = 0
  vi.mocked(isMotionReduced).mockReturnValue(false)
  vi.spyOn(performance, 'now').mockReturnValue(START)
  vi.stubGlobal(
    'requestAnimationFrame',
    vi.fn((callback: FrameRequestCallback) => {
      frames.push(callback)
      requested += 1
      return 40 + requested
    }),
  )
  vi.stubGlobal('cancelAnimationFrame', cancel)
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  vi.clearAllMocks()
})

describe('useListeningCurve with reduced motion', () => {
  beforeEach(() => {
    vi.mocked(isMotionReduced).mockReturnValue(true)
  })

  it('draws nothing before the chart has entered', () => {
    render(<Chart entered={false} target={FLAT} />)
    expect(lineD()).toBeNull()
    expect(areaD()).toBeNull()
    expect(requestAnimationFrame).not.toHaveBeenCalled()
  })

  it('draws the target curve at once when the chart enters', () => {
    const view = render(<Chart entered={false} target={FLAT} />)
    view.rerender(<Chart entered target={FLAT} />)
    expect(lineD()).toBe(listeningPath(FLAT))
    expect(areaD()).toBe(areaOf(FLAT))
    expect(requestAnimationFrame).not.toHaveBeenCalled()
  })

  it('redraws when the target changes', () => {
    const view = render(<Chart entered target={FLAT} />)
    view.rerender(<Chart entered target={HIGH} />)
    expect(lineD()).toBe(listeningPath(HIGH))
    expect(areaD()).toBe(areaOf(HIGH))
  })

  it('skips drawing when the line path is not attached', () => {
    render(<Chart entered line={false} target={FLAT} />)
    expect(areaD()).toBeNull()
  })

  it('skips drawing when the area path is not attached', () => {
    render(<Chart area={false} entered target={FLAT} />)
    expect(lineD()).toBeNull()
  })
})

describe('useListeningCurve animation', () => {
  it('waits for the first frame instead of drawing immediately', () => {
    render(<Chart entered target={FLAT} />)
    expect(lineD()).toBeNull()
    expect(frames).toHaveLength(1)
  })

  it('eases from the sound curve towards the target over 1100 ms', () => {
    render(<Chart entered target={FLAT} />)
    runFrame(START + 550)
    expect(lineD()).toBe(listeningPath(blend(SOUND_CURVE, FLAT, 0.875)))
    expect(areaD()).toBe(areaOf(blend(SOUND_CURVE, FLAT, 0.875)))
    expect(frames).toHaveLength(1)
  })

  it('lands exactly on the target and stops requesting frames', () => {
    render(<Chart entered target={FLAT} />)
    runFrame(START + 550)
    runFrame(START + 2200)
    expect(lineD()).toBe(listeningPath(FLAT))
    expect(frames).toHaveLength(0)
  })

  it('stops at exactly 1100 ms', () => {
    render(<Chart entered target={FLAT} />)
    runFrame(START + 1100)
    expect(lineD()).toBe(listeningPath(FLAT))
    expect(frames).toHaveLength(0)
  })

  it('starts the next transition from the last drawn curve', () => {
    const view = render(<Chart entered target={FLAT} />)
    runFrame(START + 1100)
    view.rerender(<Chart entered target={HIGH} />)
    runFrame(START + 550)
    expect(lineD()).toBe(listeningPath(blend(FLAT, HIGH, 0.875)))
  })

  it('cancels the pending frame on unmount', () => {
    const view = render(<Chart entered target={FLAT} />)
    runFrame(START + 550)
    view.unmount()
    expect(cancel).toHaveBeenCalledWith(42)
  })
})
