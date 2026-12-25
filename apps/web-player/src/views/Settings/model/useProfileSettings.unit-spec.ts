import { act, renderHook } from '@testing-library/react'
import type { FormEvent } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'

type ProfileUser = { description?: string; username?: string } | null
type UpdateUserVariables = {
  body: { description?: string; username: string }
}
type MutateOptions = { onSuccess?: () => void }

const doubles = vi.hoisted(() => ({
  auth: { user: null as ProfileUser },
  showApiErrorToast: vi.fn<(error: unknown) => void>(),
  showApiSuccessToast: vi.fn<(message: string) => void>(),
  updateUser: {
    isPending: false,
    mutate: vi.fn<(vars: UpdateUserVariables, opts?: MutateOptions) => void>(),
  },
  uploadAvatar: { isPending: false, mutate: vi.fn() },
}))

vi.mock('@/shared/api/feedback', () => ({
  showApiErrorToast: doubles.showApiErrorToast,
  showApiSuccessToast: doubles.showApiSuccessToast,
}))
vi.mock('@/shared/hooks', () => ({ useAuth: () => doubles.auth }))
vi.mock('@/entities/User', () => ({
  useUpdateUser: () => doubles.updateUser,
  useUploadUserAvatar: () => doubles.uploadAvatar,
}))

import { useProfileSettings } from './useProfileSettings'

type SubmitEvent = FormEvent<HTMLFormElement>

const submit = (form: { username: string; description: string }) => {
  const { result } = renderHook(() => useProfileSettings())
  act(() => {
    result.current.setUsername(form.username)
    result.current.setDescription(form.description)
  })
  const preventDefault = vi.fn()
  act(() => {
    result.current.handleSubmit({ preventDefault } as unknown as SubmitEvent)
  })
  return { preventDefault }
}

describe('useProfileSettings — profile form', () => {
  afterEach(() => {
    doubles.auth.user = null
    doubles.updateUser.isPending = false
    doubles.uploadAvatar.isPending = false
    doubles.showApiErrorToast.mockReset()
    doubles.showApiSuccessToast.mockReset()
    doubles.updateUser.mutate.mockReset()
  })

  it('prefills the form from the signed-in user', () => {
    doubles.auth.user = { description: 'Bio', username: 'alice' }
    const { result } = renderHook(() => useProfileSettings())
    expect(result.current.username).toBe('alice')
    expect(result.current.description).toBe('Bio')
  })

  it('uses empty fields when there is no user or the user has no values', () => {
    const { result, rerender } = renderHook(() => useProfileSettings())
    expect(result.current.username).toBe('')
    expect(result.current.description).toBe('')
    doubles.auth.user = {}
    rerender()
    expect(result.current.username).toBe('')
    expect(result.current.description).toBe('')
  })

  it('refreshes the form when the user changes', () => {
    doubles.auth.user = { description: 'Old', username: 'alice' }
    const { result, rerender } = renderHook(() => useProfileSettings())
    doubles.auth.user = { description: 'Old', username: 'bob' }
    rerender()
    expect(result.current.username).toBe('bob')
    doubles.auth.user = { description: 'New', username: 'bob' }
    rerender()
    expect(result.current.description).toBe('New')
  })

  it('exposes the pending state of both mutations', () => {
    doubles.updateUser.isPending = true
    const { result } = renderHook(() => useProfileSettings())
    expect(result.current.isUpdatePending).toBe(true)
    expect(result.current.isAvatarPending).toBe(false)
  })

  it('submits trimmed values and toasts on success', () => {
    const { preventDefault } = submit({
      description: '  My bio  ',
      username: '  abc  ',
    })
    expect(preventDefault).toHaveBeenCalled()
    expect(doubles.showApiErrorToast).not.toHaveBeenCalled()
    expect(doubles.updateUser.mutate).toHaveBeenCalledWith(
      { body: { description: 'My bio', username: 'abc' } },
      expect.anything(),
    )
    const options = doubles.updateUser.mutate.mock.calls[0]?.[1]
    options?.onSuccess?.()
    expect(doubles.showApiSuccessToast).toHaveBeenCalledWith('Profile updated')
  })

  it('omits a blank description', () => {
    submit({ description: '   ', username: 'alice' })
    expect(doubles.updateUser.mutate.mock.calls[0]?.[0]).toEqual({
      body: { description: undefined, username: 'alice' },
    })
  })

  it('rejects a username shorter than three characters after trimming', () => {
    submit({ description: '', username: '  ab  ' })
    expect(doubles.showApiErrorToast).toHaveBeenCalledTimes(1)
    expect(doubles.updateUser.mutate).not.toHaveBeenCalled()
  })

  it('accepts a description of exactly 500 characters', () => {
    submit({ description: 'a'.repeat(500), username: 'alice' })
    expect(doubles.showApiErrorToast).not.toHaveBeenCalled()
    expect(doubles.updateUser.mutate).toHaveBeenCalledTimes(1)
  })

  it('rejects a description longer than 500 characters', () => {
    submit({ description: 'a'.repeat(501), username: 'alice' })
    expect(doubles.showApiErrorToast).toHaveBeenCalledTimes(1)
    expect(doubles.updateUser.mutate).not.toHaveBeenCalled()
  })
})
