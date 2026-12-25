import { describe, expect, it } from 'vitest'
import { z } from 'zod'
import { ApiError } from './ApiError'
import { readJson } from './readJson'

const schema = z.object({ id: z.string() })

const readError = async (promise: Promise<unknown>): Promise<unknown> =>
  promise.then(
    () => undefined,
    (error: unknown) => error,
  )

describe('readJson', () => {
  it('returns the validated body of a successful answer', async () => {
    const response = Response.json({ id: 'a1', extra: true }, { status: 200 })
    expect(await readJson(response, schema)).toEqual({ id: 'a1' })
  })

  it('reads an empty body as null', async () => {
    expect(await readJson(new Response(null, { status: 204 }), z.null())).toBeNull()
  })

  it('throws an ApiError with the status and parsed body of a failed answer', async () => {
    const response = Response.json({ message: 'Album not found' }, { status: 404 })
    const error = await readError(readJson(response, schema))
    expect(error).toBeInstanceOf(ApiError)
    expect(error instanceof ApiError && error.status).toBe(404)
    expect(error instanceof ApiError && error.body).toEqual({ message: 'Album not found' })
  })

  it('throws an ApiError even when the failed body would satisfy the schema', async () => {
    const response = Response.json({ id: 'a1' }, { status: 500 })
    const error = await readError(readJson(response, schema))
    expect(error instanceof ApiError && error.status).toBe(500)
  })
})
