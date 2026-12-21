import { ApiRequestError } from './api-request-error'
import { ensureOk } from './ensure-ok'

describe('ensureOk', () => {
  it('accepts a successful response', () => {
    expect(() => ensureOk(new Response(null, { status: 204 }), 'Failed')).not.toThrow()
  })

  it('throws an ApiRequestError carrying the status of a failed response', () => {
    let caught: unknown
    try {
      ensureOk(new Response(null, { status: 404 }), 'Not found')
    } catch (error) {
      caught = error
    }
    expect(caught).toBeInstanceOf(ApiRequestError)
    expect(caught).toMatchObject({ message: 'Not found', status: 404 })
  })
})
