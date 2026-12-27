import { HttpErrorResponse } from '@angular/common/http'
import { describe, expect, it } from 'vitest'
import { toResourceWriteError } from './to-resource-write-error'

const httpError = (status: number) => new HttpErrorResponse({ status })

describe('toResourceWriteError', () => {
  it('maps anything that is not an HTTP response to unknown, even when it carries a status', () => {
    expect(toResourceWriteError({ status: 404 }, 'purge').reason).toBe('unknown')
    expect(toResourceWriteError(new Error('offline'), 'restore').reason).toBe('unknown')
  })

  it('maps a 404 to not-found', () => {
    expect(toResourceWriteError(httpError(404), 'restore').reason).toBe('not-found')
  })

  it.each([
    ['visibility', 'visibility-conflict'],
    ['deactivate', 'already-deactivated'],
    ['restore', 'not-deactivated'],
  ] as const)('maps a 409 on %s to %s', (operation, reason) => {
    expect(toResourceWriteError(httpError(409), operation).reason).toBe(reason)
  })

  it.each([0, 400, 500])('maps any other status (%i) to unknown', (status) => {
    expect(toResourceWriteError(httpError(status), 'deactivate').reason).toBe('unknown')
  })
})
