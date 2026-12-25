import { afterEach, describe, expect, it, vi } from 'vitest'
import { writeSignal } from './writeTimeout'

afterEach(() => {
  vi.restoreAllMocks()
})

describe('writeSignal', () => {
  it('gives each write a fresh signal that expires after 30 seconds', () => {
    const timeout = vi.spyOn(AbortSignal, 'timeout')
    const first = writeSignal()
    const second = writeSignal()

    expect(first).toBeInstanceOf(AbortSignal)
    expect(first.aborted).toBe(false)
    expect(second).not.toBe(first)
    expect(timeout).toHaveBeenCalledWith(30_000)
  })
})
