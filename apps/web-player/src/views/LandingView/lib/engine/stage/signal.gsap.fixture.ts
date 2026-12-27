/** Tween variables as the signal passes them to `gsap.to`. */
export type TweenVars = {
  duration?: number
  ease?: string
  overwrite?: boolean | 'auto'
  onComplete?: () => void
  [key: string]: unknown
}

/** Every `gsap.to` call, in order, instead of a running animation. */
export const tweens: { target: object; vars: TweenVars }[] = []
/** Targets `gsap.isTweening` reports as busy. */
export const busy = new Set<object>()

/** Stands in for gsap: records tweens, answers `isTweening` from `busy`. */
export const fakeGsap = {
  to: (target: object, vars: TweenVars) => {
    tweens.push({ target, vars })
    return {}
  },
  isTweening: (target: object) => busy.has(target),
}

export const resetGsap = () => {
  tweens.length = 0
  busy.clear()
}

/** The tweens sent to one target, oldest first. */
export const tweensOf = ({ target }: { target: object }) =>
  tweens.filter((t) => t.target === target).map((t) => t.vars)
