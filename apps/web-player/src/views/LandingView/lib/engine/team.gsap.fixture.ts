/** Tween options that are not animated values. */
type Vars = Record<string, unknown>

/** One recorded gsap call. */
export type TeamGsapCall = {
  method: string
  target: unknown
  vars: Vars
  to?: Vars
}

/**
 * What the team jar asked gsap to do. Tweens on plain objects finish at once (their numbers are
 * written and their callbacks run); a timeline's own `onComplete` waits for `finishTimelines`.
 */
export const teamGsap = {
  calls: [] as TeamGsapCall[],
  ticks: [] as (() => void)[],
  ratio: 1,
  timelineEnds: [] as (() => void)[],
}

const OPTIONS = new Set(['duration', 'ease', 'onUpdate', 'onComplete'])

const finishTween = (target: unknown, vars: Vars) => {
  if (typeof target === 'object' && target && !(target instanceof Element))
    for (const [key, value] of Object.entries(vars))
      if (!OPTIONS.has(key) && typeof value === 'number')
        Reflect.set(target, key, value)
  const { onUpdate, onComplete } = vars
  if (typeof onUpdate === 'function') onUpdate()
  if (typeof onComplete === 'function') onComplete()
}

/** A gsap stand-in for the team jar (wired with vi.mock in each spec). */
export const fakeGsap = {
  set: (target: unknown, vars: Vars) => {
    teamGsap.calls.push({ method: 'set', target, vars })
  },
  to: (target: unknown, vars: Vars) => {
    teamGsap.calls.push({ method: 'to', target, vars })
    finishTween(target, vars)
  },
  fromTo: (target: unknown, vars: Vars, to: Vars) => {
    teamGsap.calls.push({ method: 'fromTo', target, vars, to })
  },
  killTweensOf: (target: unknown) => {
    teamGsap.calls.push({ method: 'killTweensOf', target, vars: {} })
  },
  timeline: (options: Vars = {}) => {
    const { onComplete } = options
    if (typeof onComplete === 'function')
      teamGsap.timelineEnds.push(() => onComplete())
    const tl = {
      to: (target: unknown, vars: Vars) => {
        teamGsap.calls.push({ method: 'tl.to', target, vars })
        finishTween(target, vars)
        return tl
      },
    }
    return tl
  },
  ticker: {
    add: (fn: () => void) => {
      teamGsap.ticks.push(fn)
    },
    remove: (fn: () => void) => {
      teamGsap.ticks = teamGsap.ticks.filter((t) => t !== fn)
    },
    deltaRatio: () => teamGsap.ratio,
  },
}

/** Clears the record between specs. */
export const resetTeamGsap = () => {
  teamGsap.calls = []
  teamGsap.ticks = []
  teamGsap.ratio = 1
  teamGsap.timelineEnds = []
}

/** Lets every running timeline reach its end. */
export const finishTimelines = () => {
  const ends = teamGsap.timelineEnds
  teamGsap.timelineEnds = []
  for (const end of ends) end()
}

/** Calls of one method on one target, in order. */
export const callsOn = ({
  method,
  target,
}: {
  method: string
  target: unknown
}) => teamGsap.calls.filter((c) => c.method === method && c.target === target)
