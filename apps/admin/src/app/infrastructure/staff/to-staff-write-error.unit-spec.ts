import { HttpErrorResponse } from '@angular/common/http'
import { StaffWriteError } from '@domain/staff'
import { describe, expect, it } from 'vitest'
import { toStaffWriteError } from './to-staff-write-error'

const httpError = (status: number) => new HttpErrorResponse({ status })

describe('toStaffWriteError', () => {
  it('answers unknown for a failure that is not an HTTP response, even one carrying a status', () => {
    const error = toStaffWriteError({ status: 400 }, 'update-permissions')

    expect(error).toBeInstanceOf(StaffWriteError)
    expect(error.reason).toBe('unknown')
  })

  it('answers unknown for an HTTP status it does not recognise', () => {
    const error = toStaffWriteError(httpError(500), 'create')

    expect(error).toBeInstanceOf(StaffWriteError)
    expect(error.reason).toBe('unknown')
  })

  it('reads a 400 on create or assign-role as an unknown permission', () => {
    expect(toStaffWriteError(httpError(400), 'create').reason).toBe('unknown-permission')
    expect(toStaffWriteError(httpError(400), 'assign-role').reason).toBe('unknown-permission')
  })

  it('reads a 400 on update-permissions as not allowed', () => {
    expect(toStaffWriteError(httpError(400), 'update-permissions').reason).toBe('not-allowed')
  })
})
