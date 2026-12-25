import type { ReleaseWorkspace } from '@entities/release'
import { renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useCelebration } from './useCelebration'

const confetti = vi.hoisted(() => ({ burst: vi.fn<() => void>() }))

vi.mock('@shared/lib/confetti', () => ({ burstConfetti: confetti.burst }))

const STORAGE_KEY = 'bitrate.artist-celebrated.v1'

type Release = Pick<ReleaseWorkspace, 'id' | 'status'>

function celebrate(release: Release) {
  return renderHook((props: Release) => useCelebration(props), {
    initialProps: release,
  })
}

function stored(): unknown {
  return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null')
}

beforeEach(() => {
  localStorage.clear()
})

afterEach(() => {
  vi.restoreAllMocks()
  confetti.burst.mockReset()
  localStorage.clear()
})

describe('useCelebration', () => {
  it.each(['READY', 'RELEASED'] as const)(
    'bursts and remembers a release that became %s',
    (status) => {
      celebrate({ id: 'r1', status })

      expect(confetti.burst).toHaveBeenCalledTimes(1)
      expect(stored()).toEqual([`r1:${status}`])
    },
  )

  it.each(['DRAFT', 'SUBMITTED', 'SCHEDULED'] as const)(
    'stays quiet for a %s release',
    (status) => {
      celebrate({ id: 'r1', status })

      expect(confetti.burst).not.toHaveBeenCalled()
      expect(localStorage.getItem(STORAGE_KEY)).toBeNull()
    },
  )

  it('does not celebrate the same moment twice', () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(['r1:READY']))

    celebrate({ id: 'r1', status: 'READY' })

    expect(confetti.burst).not.toHaveBeenCalled()
    expect(stored()).toEqual(['r1:READY'])
  })

  it('celebrates the same release again at a new milestone', () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(['r1:READY']))

    celebrate({ id: 'r1', status: 'RELEASED' })

    expect(confetti.burst).toHaveBeenCalledTimes(1)
    expect(stored()).toEqual(['r1:READY', 'r1:RELEASED'])
  })

  it('keeps only string entries of the remembered history', () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify([42, 'r0:READY', null]))

    celebrate({ id: 'r1', status: 'READY' })

    expect(confetti.burst).toHaveBeenCalledTimes(1)
    expect(stored()).toEqual(['r0:READY', 'r1:READY'])
  })

  it.each([
    ['a non-array value', '{"r1:READY":true}'],
    ['broken JSON', 'not json'],
  ])('starts a fresh history from %s', (_label, raw) => {
    localStorage.setItem(STORAGE_KEY, raw)

    celebrate({ id: 'r1', status: 'READY' })

    expect(confetti.burst).toHaveBeenCalledTimes(1)
    expect(stored()).toEqual(['r1:READY'])
  })

  it('forgets the oldest moments beyond the remembered limit', () => {
    const history = Array.from(
      { length: 200 },
      (_, index) => `old-${index}:READY`,
    )
    localStorage.setItem(STORAGE_KEY, JSON.stringify(history))

    celebrate({ id: 'r1', status: 'READY' })

    expect(stored()).toEqual([...history.slice(1), 'r1:READY'])
  })

  it('still bursts when storage cannot be written', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('quota exceeded')
    })

    celebrate({ id: 'r1', status: 'READY' })

    expect(confetti.burst).toHaveBeenCalledTimes(1)
  })

  it('celebrates when an open release reaches a milestone', () => {
    const { rerender } = celebrate({ id: 'r1', status: 'SUBMITTED' })
    expect(confetti.burst).not.toHaveBeenCalled()

    rerender({ id: 'r1', status: 'READY' })

    expect(confetti.burst).toHaveBeenCalledTimes(1)
    expect(stored()).toEqual(['r1:READY'])
  })

  it('celebrates another release opened in the same view', () => {
    const { rerender } = celebrate({ id: 'r1', status: 'READY' })

    rerender({ id: 'r2', status: 'READY' })

    expect(confetti.burst).toHaveBeenCalledTimes(2)
    expect(stored()).toEqual(['r1:READY', 'r2:READY'])
  })
})
