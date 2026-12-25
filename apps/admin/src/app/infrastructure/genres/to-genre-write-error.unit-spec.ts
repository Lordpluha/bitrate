import { HttpErrorResponse } from '@angular/common/http'
import { describe, expect, it } from 'vitest'
import { toGenreWriteError } from './to-genre-write-error'

function httpError(status: number, error: unknown = null): HttpErrorResponse {
  return new HttpErrorResponse({ status, error })
}

describe('toGenreWriteError', () => {
  it('maps a 400 to invalid', () => {
    expect(toGenreWriteError(httpError(400), 'create').reason).toBe('invalid')
  })

  it('maps a 404 to not-found', () => {
    expect(toGenreWriteError(httpError(404), 'update').reason).toBe('not-found')
  })

  it('maps a status it does not know to unknown', () => {
    expect(toGenreWriteError(httpError(500), 'delete').reason).toBe('unknown')
  })

  it('maps a 409 on delete with an unreadable body to in-use without counts', () => {
    const error = toGenreWriteError(httpError(409, { counts: 'many' }), 'delete')

    expect(error.reason).toBe('in-use')
    expect(error.counts).toBeUndefined()
  })

  it('treats a failure that is not an HTTP response as unknown, whatever it carries', () => {
    expect(toGenreWriteError({ status: 400 }, 'create').reason).toBe('unknown')
    expect(toGenreWriteError(null, 'create').reason).toBe('unknown')
  })
})
