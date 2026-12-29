import { describe, expect, it } from 'vitest'
import { ApiError } from './ApiError'
import { orNotFound } from './orNotFound'

const catchError = (run: () => unknown): unknown => {
  try {
    run()
  } catch (error) {
    return error
  }
  return undefined
}

describe('orNotFound', () => {
  it('returns a present value unchanged', () => {
    const track = { id: 't1' }
    expect(orNotFound(track)).toBe(track)
  })

  it('keeps falsy but present values', () => {
    expect(orNotFound(0)).toBe(0)
    expect(orNotFound('')).toBe('')
    expect(orNotFound(false)).toBe(false)
  })

  it.each([null, undefined])('turns %s into a not-found ApiError', (value) => {
    const error = catchError(() => orNotFound(value))
    expect(error).toBeInstanceOf(ApiError)
    expect(error instanceof ApiError && error.isNotFound).toBe(true)
  })
})
