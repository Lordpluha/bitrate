import { describe, expect, it } from 'vitest'
import { LID, turnLid } from './lidThread'

const span = 600

describe('turnLid', () => {
  it('loosens the lid when it is dragged right and tightens it when dragged left', () => {
    expect(turnLid({ turns: 0.5, dx: 60, span })).toBeCloseTo(0.6)
    expect(turnLid({ turns: 0.5, dx: -60, span })).toBeCloseTo(0.4)
  })

  it('cannot be tightened past closed', () => {
    expect(turnLid({ turns: 0.05, dx: -300, span })).toBe(0)
  })

  it('is stiff while the seal is still unbroken', () => {
    const fromSealed = turnLid({ turns: 0, dx: 30, span })
    const loose = turnLid({ turns: 0.5, dx: 30, span }) - 0.5
    expect(fromSealed).toBeGreaterThan(0)
    expect(fromSealed).toBeLessThan(loose)
  })

  it('stops at the end of the thread, where the lid comes off', () => {
    expect(turnLid({ turns: 0.9, dx: 600, span })).toBe(LID.offTurns)
  })

  it('takes several strokes to come off, like a real lid', () => {
    let turns = 0
    let strokes = 0
    while (turns < LID.offTurns && strokes < 20) {
      turns = turnLid({ turns, dx: 300, span })
      strokes++
    }
    expect(strokes).toBeGreaterThanOrEqual(3)
    expect(turns).toBe(LID.offTurns)
  })

  it('turns a sealed lid by only the grip share of the drag until the seal breaks', () => {
    expect(turnLid({ turns: 0, dx: 30, span })).toBeCloseTo(
      0.05 * LID.sealGrip,
      10,
    )
  })

  it('runs freely for the rest of a drag once the seal breaks', () => {
    /* 0.01 turn breaks the seal and costs 0.01 / grip of the 0.1 drag; the rest turns freely */
    const rest = 0.1 - 0.01 / LID.sealGrip
    expect(turnLid({ turns: 0.07, dx: 60, span })).toBeCloseTo(
      0.07 + 0.01 + rest,
      10,
    )
  })

  it('tightens a lid near the seal without any stiffness', () => {
    expect(turnLid({ turns: 0.07, dx: -6, span })).toBeCloseTo(0.06, 10)
  })
})
