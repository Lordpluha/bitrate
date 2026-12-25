import { vi } from 'vitest'
import type { EngineContext } from './context'
import type { Stage } from './stage'

/** Collaborator doubles the `mountLanding` specs install through `vi.mock`. */
export const engine = {
  drawSpecs: vi.fn<(t: number) => void>(),
  glitch: vi.fn<(el: Element) => void>(),
  paint: vi.fn<() => void>(),
  clearTokenCache: vi.fn<() => void>(),
  mountPointer: vi.fn<(ctx: EngineContext) => void>(),
  mountCursor: vi.fn<(ctx: EngineContext) => void>(),
  team: vi.fn<() => void>(),
  cta: vi.fn<() => void>(),
  resetPartners: vi.fn<() => void>(),
  mountPartners2d: vi.fn<(ctx: EngineContext) => () => void>(),
  mountParticles2d:
    vi.fn<(args: { ctx: EngineContext; canvas: HTMLCanvasElement }) => void>(),
  hasWebGL: vi.fn<() => boolean>(),
  createStage:
    vi.fn<
      (args: {
        ctx: EngineContext
        canvas: HTMLCanvasElement
      }) => Promise<Stage>
    >(),
  playIntro: vi.fn<(ctx: EngineContext) => Promise<void>>(),
  start: vi.fn<(intro: Promise<void>) => void>(),
  mountScenes: vi.fn<(ctx: EngineContext, deps: SceneDepsSeen) => void>(),
  ticker: {
    add: vi.fn<(fn: (t: number) => void) => void>(),
    remove: vi.fn<(fn: (t: number) => void) => void>(),
  },
  delayedCall: vi.fn<(delay: number, fn: () => void) => void>(),
  killTweensOf: vi.fn<(targets: NodeListOf<Element>) => void>(),
}

/** What `mountScenes` receives as its second argument. */
export type SceneDepsSeen = {
  stage: Stage | null
  glitch: (el: Element) => void
  onEnter: Record<string, (() => void) | undefined>
}

export const fakeStage = (): Stage => ({
  go: vi.fn(),
  relayout: vi.fn(),
  retheme: vi.fn(),
  start: vi.fn(),
  still: vi.fn(),
  dispose: vi.fn(),
})

/** Resets every double to its default answer. */
export const resetEngine = () => {
  vi.clearAllMocks()
  engine.mountPartners2d.mockReturnValue(engine.resetPartners)
  engine.hasWebGL.mockReturnValue(false)
  engine.playIntro.mockResolvedValue(undefined)
  engine.createStage.mockImplementation(() => new Promise<Stage>(() => {}))
}
