import { render } from '@testing-library/react'
import { vi } from 'vitest'
import type { ListeningPeriod } from '../lib/listeningPreview'
import { useListeningReorder } from './useListeningReorder'

/** Row tops keyed by `data-response-track`; tests move rows between periods. */
export const tops: Record<string, number> = {}

export type FakeAnimation = { cancel: ReturnType<typeof vi.fn> }

export function setTops(next: Record<string, number>) {
  for (const key of Object.keys(tops)) delete tops[key]
  Object.assign(tops, next)
}

export function stubRowTops() {
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(
    function (this: Element) {
      const top = tops[this.getAttribute('data-response-track') ?? ''] ?? 0
      return { top } as DOMRect
    },
  )
}

/** Installs `animate` on elements; each call returns a fresh cancellable animation. */
export function stubAnimate() {
  const created: FakeAnimation[] = []
  const animate = vi.fn(
    (_keyframes: Keyframe[], _options: KeyframeAnimationOptions) => {
      const animation = { cancel: vi.fn() }
      created.push(animation)
      return animation
    },
  )
  Object.defineProperty(HTMLElement.prototype, 'animate', {
    configurable: true,
    writable: true,
    value: animate,
  })
  return { animate, created }
}

/** Installs `getAnimations`, reporting one running animation per row. */
export function stubRunningAnimations() {
  const running = { cancel: vi.fn() }
  Object.defineProperty(HTMLElement.prototype, 'getAnimations', {
    configurable: true,
    writable: true,
    value: vi.fn(() => [running]),
  })
  return running
}

export function removeAnimationStubs() {
  Reflect.deleteProperty(HTMLElement.prototype, 'animate')
  Reflect.deleteProperty(HTMLElement.prototype, 'getAnimations')
}

type ListProps = {
  period: ListeningPeriod
  tracks: readonly string[]
  attach?: boolean
  onCapture: (capture: () => void) => void
}

function List({ period, tracks, attach = true, onCapture }: ListProps) {
  const { listRef, capture } = useListeningReorder(period)
  onCapture(capture)
  return (
    <ol ref={attach ? listRef : undefined}>
      {tracks.map((track) => (
        <li data-response-track={track} key={track}>
          {track}
        </li>
      ))}
    </ol>
  )
}

export function renderList(
  period: ListeningPeriod,
  tracks: readonly string[],
  attach = true,
) {
  const latest: { capture: () => void } = { capture: () => undefined }
  const onCapture = (capture: () => void) => {
    latest.capture = capture
  }
  const view = render(
    <List
      attach={attach}
      onCapture={onCapture}
      period={period}
      tracks={tracks}
    />,
  )
  return {
    ...view,
    capture: () => latest.capture(),
    update: (
      next: ListeningPeriod,
      nextTracks: readonly string[] = tracks,
      nextAttach = attach,
    ) =>
      view.rerender(
        <List
          attach={nextAttach}
          onCapture={onCapture}
          period={next}
          tracks={nextTracks}
        />,
      ),
  }
}
