import { provideZonelessChangeDetection } from '@angular/core'
import { TestBed } from '@angular/core/testing'
import { type Credentials, type Staff, StaffSessionRepository } from '@domain/staff'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { RestoreSessionUseCase } from './restore-session.use-case'
import { SessionStore } from './session.store'

const currentStaff = vi.fn<() => Promise<Staff | null>>()

class StubStaffSessionRepository extends StaffSessionRepository {
  override signIn(_credentials: Credentials): Promise<Staff> {
    throw new Error('not used')
  }

  override currentStaff(): Promise<Staff | null> {
    return currentStaff()
  }

  override signOut(): Promise<void> {
    throw new Error('not used')
  }
}

const MODERATOR: Staff = {
  id: '3f2504e0-4f89-41d3-9a0c-0305e82c3301',
  email: 'ops@bitrate.me',
  username: 'ops',
  roleId: 'c1b1d2e3-4f5a-4b6c-8d7e-9f0a1b2c3d4e',
  roleName: 'MODERATOR',
  permissions: ['reports:read'],
}

describe('RestoreSessionUseCase', () => {
  let useCase: RestoreSessionUseCase
  let store: SessionStore

  beforeEach(() => {
    currentStaff.mockReset()
    TestBed.resetTestingModule()
    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        { provide: StaffSessionRepository, useClass: StubStaffSessionRepository },
      ],
    })
    useCase = TestBed.inject(RestoreSessionUseCase)
    store = TestBed.inject(SessionStore)
  })

  it('resolves to the operator the cookie belongs to and signs them in', async () => {
    currentStaff.mockResolvedValue(MODERATOR)

    expect(await useCase.execute()).toBe(MODERATOR)
    expect(store.currentStaff()).toBe(MODERATOR)
    expect(store.isSignedIn()).toBe(true)
  })

  it('resolves to null and leaves nobody signed in without a valid session', async () => {
    store.set(MODERATOR)
    currentStaff.mockResolvedValue(null)

    expect(await useCase.execute()).toBeNull()
    expect(store.currentStaff()).toBeNull()
  })

  it('shares one request between concurrent callers', async () => {
    currentStaff.mockResolvedValue(MODERATOR)

    const results = await Promise.all([useCase.execute(), useCase.execute()])

    expect(results).toEqual([MODERATOR, MODERATOR])
    expect(currentStaff).toHaveBeenCalledTimes(1)
  })

  it('asks the API again once the previous request has settled', async () => {
    currentStaff.mockResolvedValueOnce(null).mockResolvedValueOnce(MODERATOR)

    expect(await useCase.execute()).toBeNull()
    expect(await useCase.execute()).toBe(MODERATOR)
    expect(currentStaff).toHaveBeenCalledTimes(2)
  })

  it('retries after a failed request instead of replaying the failure', async () => {
    currentStaff.mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce(MODERATOR)

    await expect(useCase.execute()).rejects.toThrow('offline')
    expect(await useCase.execute()).toBe(MODERATOR)
  })
})
