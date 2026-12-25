import { render } from '@testing-library/react'
import { vi } from 'vitest'
import { useCreditsScene } from './useCreditsScene'

type Box = { x: number; y: number; width: number; height: number }
export type SceneState = ReturnType<typeof useCreditsScene>

export type SceneParts = {
  person?: boolean
  artwork?: boolean
  splits?: boolean
  stage?: boolean
  attach?: boolean
}

/** Boxes keyed by each element's `data-box`; tests move them between measures. */
export const boxes: Record<string, Box> = {}

export const SCENE: Box = { x: 10, y: 20, width: 400, height: 300 }
export const PERSON_0: Box = { x: 100, y: 100, width: 40, height: 20 }
export const PERSON_1: Box = { x: 300, y: 200, width: 40, height: 20 }

export function setBoxes(next: Record<string, Box>) {
  for (const key of Object.keys(boxes)) delete boxes[key]
  Object.assign(boxes, next)
}

export function stubRects() {
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(
    function (this: Element) {
      const key = this.getAttribute('data-box') ?? ''
      const box = boxes[key] ?? { x: 0, y: 0, width: 0, height: 0 }
      return { ...box, top: box.y, left: box.x } as DOMRect
    },
  )
}

function Scene({
  selected,
  parts,
  onState,
}: {
  selected: number
  parts: SceneParts
  onState: (state: SceneState) => void
}) {
  const state = useCreditsScene(selected)
  onState(state)
  const { person = true, artwork = true, splits = true, stage = false } = parts
  return (
    <div
      data-box="scene"
      data-testid="scene"
      ref={parts.attach === false ? undefined : state.sceneRef}
    >
      {person ? (
        <>
          <span data-box="person-0" data-credit-person="0" />
          <span data-box="person-1" data-credit-person="1" />
        </>
      ) : null}
      {stage ? (
        <div className="artist-credits-release-stage" data-box="stage" />
      ) : null}
      {artwork ? (
        <div className="artist-credits-artwork" data-box="artwork" />
      ) : null}
      {splits ? (
        <div className="artist-credits-splits" data-box="splits" />
      ) : null}
    </div>
  )
}

export function renderScene(selected = 0, parts: SceneParts = {}) {
  const latest: { current: SceneState | null } = { current: null }
  const onState = (state: SceneState) => {
    latest.current = state
  }
  const view = render(
    <Scene onState={onState} parts={parts} selected={selected} />,
  )
  return {
    ...view,
    state: () => {
      if (!latest.current) throw new Error('Scene did not render')
      return latest.current
    },
    select: (next: number) =>
      view.rerender(<Scene onState={onState} parts={parts} selected={next} />),
  }
}
