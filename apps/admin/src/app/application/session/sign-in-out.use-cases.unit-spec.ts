import { provideZonelessChangeDetection } from '@angular/core'
import { TestBed } from '@angular/core/testing'
import { type Credentials, type Staff, StaffSessionRepository } from '@domain/staff'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { SessionStore } from './session.store'
import { SignInUseCase } from './sign-in.use-case'
import { SignOutUseCase } from './sign-out.use-case'

const signIn = vi.fn<(credentials: Credentials) => Promise<Staff>>()
const signOut = vi.fn<() => Promise<void>>()

class StubStaffSessionRepository extends StaffSessionRepository {
  override signIn(credentials: Credentials): Promise<Staff> {
    return signIn(credentials)
  }

  override currentStaff(): Promise<Staff | null> {
    throw new Error('not used')
  }

  override signOut(): Promise<void> {
    return signOut()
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

const CREDENTIALS: Credentials = { email: 'ops@bitrate.me', password: 'correct horse' }

describe('sign in and sign out', () => {
  let store: SessionStore

  beforeEach(() => {
    signIn.mockReset()
    signOut.mockReset()
    TestBed.resetTestingModule()
    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        { provide: StaffSessionRepository, useClass: StubStaffSessionRepository },
      ],
    })
    store = TestBed.inject(SessionStore)
  })

  it('signs in with the credentials and remembers the operator', async () => {
    signIn.mockResolvedValue(MODERATOR)

    expect(await TestBed.inject(SignInUseCase).execute(CREDENTIALS)).toBe(MODERATOR)
    expect(signIn).toHaveBeenCalledWith(CREDENTIALS)
    expect(store.currentStaff()).toBe(MODERATOR)
  })

  it('leaves nobody signed in when the credentials are rejected', async () => {
    signIn.mockRejectedValue(new Error('invalid credentials'))

    await expect(TestBed.inject(SignInUseCase).execute(CREDENTIALS)).rejects.toThrow()
    expect(store.currentStaff()).toBeNull()
  })

  it('ends the session on the API and forgets the operator', async () => {
    store.set(MODERATOR)
    signOut.mockResolvedValue(undefined)

    await TestBed.inject(SignOutUseCase).execute()

    expect(signOut).toHaveBeenCalledTimes(1)
    expect(store.currentStaff()).toBeNull()
  })

  it('forgets the operator even when the API call fails, and reports the failure', async () => {
    store.set(MODERATOR)
    signOut.mockRejectedValue(new Error('offline'))

    await expect(TestBed.inject(SignOutUseCase).execute()).rejects.toThrow('offline')
    expect(store.currentStaff()).toBeNull()
  })
})
