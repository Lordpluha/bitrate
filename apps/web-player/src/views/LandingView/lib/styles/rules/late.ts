import type { LandingRule } from './types'

/** Late overrides that must win over every rule above. */
export const LATE: readonly LandingRule[] = [
  [
    'hc-bio',
    '[.hc_&]:mt-[10px] [.hc_&]:[font-size:13px] [.hc_&]:text-foreground',
  ],
  ['intro', '[&[hidden]]:hidden'],
  [
    'scene',
    'motion-reduce:relative motion-reduce:visible motion-reduce:h-[100vh] motion-reduce:min-h-[640px]',
  ],
  ['intro', 'motion-reduce:hidden'],
]
