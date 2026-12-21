import { HttpErrorResponse } from '@angular/common/http'
import { RoleWriteError } from '@domain/role'
import { describe, expect, it } from 'vitest'
import { toRoleWriteError } from './to-role-write-error'

const httpError = (status: number) => new HttpErrorResponse({ status })

describe('toRoleWriteError', () => {
  it('answers unknown for a failure that is not an HTTP response, even one carrying a status', () => {
    const error = toRoleWriteError({ status: 400 }, 'create')

    expect(error).toBeInstanceOf(RoleWriteError)
    expect(error.reason).toBe('unknown')
  })

  it('answers unknown for an HTTP status it does not recognise', () => {
    const error = toRoleWriteError(httpError(500), 'update')

    expect(error).toBeInstanceOf(RoleWriteError)
    expect(error.reason).toBe('unknown')
  })

  it('reads a 409 as a duplicate name on update', () => {
    expect(toRoleWriteError(httpError(409), 'update').reason).toBe('duplicate-name')
  })
})
