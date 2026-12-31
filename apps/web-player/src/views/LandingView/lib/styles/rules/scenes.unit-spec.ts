import { describe, expect, it } from 'vitest'
import { SCENES } from './scenes'

type Expectation = readonly [what: string, marker: string, token: string]

const hasToken = (marker: string, token: string) =>
  SCENES.some(([m, u]) => m === marker && u.split(' ').includes(token))

const EXPECTATIONS: readonly Expectation[] = [
  ['lays the tech strip out as a row', 'tech', 'h-[70px]'],
  ['stacks each tech cell as a grid', 'tech', '[&_div]:grid'],
  ['sets tech labels in the data font', 'tech', '[&_b]:tracking-[0.08em]'],
  ['lays a queue row out as a row', 'qrow', 'rounded-[10px]'],
  ['highlights the playing queue row', 'qrow', '[&.now]:bg-secondary'],
  ['positions the steps track', 'steps', 'relative'],
  ['draws the steps track', 'track', '[.steps_&]:bg-border'],
  ['fills three quarters of the track', 'fill', '[.steps_&]:origin-[left]'],
  ['centres each step label', 'step', '[justify-items:center]'],
  ['rounds each step badge', 'step', '[&_b]:rounded-[50%]'],
  ['fills done step badges', 'step', '[&.done_b]:bg-primary'],
  ['fills the current step badge', 'step', '[&.now_b]:bg-primary'],
  ['brightens the current step label', 'step', '[&.now]:text-foreground'],
  ['enlarges stat numbers', 'stats', '[&_b]:[font-size:34px]'],
  ['centres the intro title', 'intro', '[&_b]:left-1/2'],
  ['centres the intro mono line', 'mono', '[.intro_&]:left-1/2'],
  [
    'drops the intro title below the logo',
    'intro',
    '[&_b]:top-[calc(50%_+_min(100vw,100vh)_*_0.15_+_26px)]',
  ],
  ['enlarges the intro title', 'intro', '[&_b]:[font-size:24px]'],
  ['sets history row titles', 'hrow', '[&_b]:[font-size:13px]'],
  ['inverts the scrub time', 'cur-scrub', '[&_b]:bg-foreground'],
  ['outlines the current task', 'now', '[&.task]:border-accent'],
  ['outlines the selected version', 'sel', '[&.ver]:border-accent'],
  ['lays a candidate out as a row', 'cand', 'bg-secondary'],
  ['colours the candidate rank', 'r', '[.cand_&]:text-accent'],
  ['stacks the meter', 'meter', 'grid'],
  ['thickens the meter progress', 'prog', '[.meter_&]:h-[6px]'],
  ['aligns the bands to the bottom', 'bands', 'items-end'],
  ['clips the horizon glow', 'horizon', 'overflow-hidden'],
  ['dashes the drop zone', 'drop', 'border-dashed'],
  ['draws the toggle track', 'toggle', 'w-[34px]'],
  ['draws the toggle knob', 'toggle', "[&::after]:[content:'']"],
  ['fills a toggle that is on', 'toggle', '[&.on]:bg-primary'],
  [
    'slides the knob of a toggle that is on',
    'toggle',
    '[&.on::after]:[transform:translateX(14px)]',
  ],
  ['lays the library row out in columns', 'lrow', 'grid'],
  ['sets the library header row small', 'lrow', '[&.hd]:[font-size:10px]'],
  [
    'highlights a hovered library result',
    'lrow',
    '[&.lres:hover]:bg-secondary',
  ],
  ['lays a version row out in columns', 'vrow', 'grid-cols-[16px_1fr_auto]'],
  ['draws the version dot', 'dot', '[.vrow_&]:rounded-[50%]'],
  ['fills the selected version dot', 'dot', '[.vrow.sel_&]:bg-accent'],
  ['draws the version line', 'vline', 'w-[2px]'],
  ['spaces the rail navigation', 'rail-nav', 'gap-[30px]'],
  ['highlights the active rail item', 'on', '[.rail-nav_&]:bg-secondary'],
  ['places graph nodes freely', 'node', 'absolute'],
  ['sets node captions small', 'node', '[&_small]:block'],
  ['rings the focused node', 'node', '[&.focus]:border-accent'],
  ['enlarges the focused avatar', 'av', '[.node.focus_&]:w-[76px]'],
  ['places graph tags freely', 'tag', 'absolute'],
  ['draws graph edges as lines', 'graph', '[&_svg_path]:[fill:none]'],
  ['colours influence edges', 'p-inf', '[stroke:var(--accent)]'],
  ['dashes similarity edges', 'p-sim', '[stroke-dasharray:5_6]'],
  ['dots scene edges', 'p-scn', '[stroke-dasharray:1_6]'],
  ['lays the legend out as a row', 'legend', 'flex'],
  ['lays the route out as a row', 'route', 'flex'],
  ['rounds route numbers', 'n', '[.route_&]:rounded-[50%]'],
  ['rounds the phone frame', 'phone', 'rounded-[38px]'],
  ['marks comments on the waveform', 'cmark', 'bg-magenta-500'],
  ['lays a comment out in columns', 'cmt', 'grid-cols-[34px_1fr]'],
  ['colours comment timestamps', 'ts', '[.cmt_&]:text-accent'],
  ['rounds the dome top', 'dome', 'rounded-[600px_600px_0_0]'],
  ['spreads the footer', 'footer', 'justify-between'],
  ['keeps footer links plain', 'footer', '[&_a]:no-underline'],
  ['brightens hovered footer links', 'footer', '[&_a:hover]:text-foreground'],
]

describe('SCENES', () => {
  it('pairs every entry with a marker and non-empty utilities', () => {
    expect(SCENES.length).toBeGreaterThan(0)
    for (const rule of SCENES) {
      expect(rule).toHaveLength(2)
      const [marker, utilities] = rule
      expect(marker.trim().length).toBeGreaterThan(0)
      expect(utilities.trim().length).toBeGreaterThan(0)
    }
  })

  it.each(EXPECTATIONS)('%s', (_what, marker, token) => {
    expect(hasToken(marker, token)).toBe(true)
  })
})
