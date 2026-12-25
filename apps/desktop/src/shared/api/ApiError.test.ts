import { describe, expect, it } from 'vitest'
import { ApiError } from './ApiError'

const fallback = 'Request failed with status 500'

describe('ApiError', () => {
  it('names itself and keeps the status and body', () => {
    const body = { message: 'Boom' }
    const error = new ApiError(500, body)
    expect(error).toBeInstanceOf(Error)
    expect(error.name).toBe('ApiError')
    expect(error.status).toBe(500)
    expect(error.body).toBe(body)
  })

  it('is not found only for 404', () => {
    expect(new ApiError(404, null).isNotFound).toBe(true)
    expect(new ApiError(401, null).isNotFound).toBe(false)
  })

  it('is unauthorized only for 401', () => {
    expect(new ApiError(401, null).isUnauthorized).toBe(true)
    expect(new ApiError(404, null).isUnauthorized).toBe(false)
  })
})

describe('ApiError message', () => {
  it('uses a string message from the body', () => {
    expect(new ApiError(500, { message: 'Boom' }).message).toBe('Boom')
  })

  it('uses the first validation message', () => {
    expect(new ApiError(400, { message: ['email is invalid', 'too short'] }).message).toBe(
      'email is invalid',
    )
  })

  it.each([
    ['a null body', null],
    ['a text body', 'Internal Server Error'],
    ['a body without a message', { error: 'Oops' }],
    ['a non-string message list', { message: [42] }],
    ['an array-like message', { message: { 0: 'hidden' } }],
    ['a numeric message', { message: 7 }],
  ])('falls back to the status for %s', (_label, body) => {
    expect(new ApiError(500, body).message).toBe(fallback)
  })
})
