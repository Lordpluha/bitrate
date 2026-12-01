import { describe, expect, it } from 'vitest'
import { ApiError } from './ApiError'
import { unwrap } from './unwrap'

describe('unwrap', () => {
  it('returns the data of a successful call', () => {
    expect(unwrap({ data: { id: 1 }, response: new Response(null, { status: 200 }) })).toEqual({
      id: 1,
    })
  })

  it('throws an ApiError carrying the status and the API message', () => {
    const call = () =>
      unwrap({
        error: { message: 'Album not found' },
        response: new Response(null, { status: 404 }),
      })
    expect(call).toThrow(ApiError)
    try {
      call()
    } catch (error) {
      expect(error).toBeInstanceOf(ApiError)
      expect((error as ApiError).isNotFound).toBe(true)
      expect((error as ApiError).message).toBe('Album not found')
    }
  })

  it('reads the first validation message from a list', () => {
    const error = new ApiError(400, { message: ['email must be an email', 'other'] })
    expect(error.message).toBe('email must be an email')
  })
})
