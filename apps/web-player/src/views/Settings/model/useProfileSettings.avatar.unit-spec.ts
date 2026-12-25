import { act, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

type MutateOptions = { onSuccess?: () => void }

const doubles = vi.hoisted(() => ({
  showApiErrorToast: vi.fn<(error: unknown) => void>(),
  showApiSuccessToast: vi.fn<(message: string) => void>(),
  uploadAvatar: {
    isPending: true,
    mutate: vi.fn<(file: File, opts?: MutateOptions) => void>(),
  },
}))

vi.mock('@/shared/api/feedback', () => ({
  showApiErrorToast: doubles.showApiErrorToast,
  showApiSuccessToast: doubles.showApiSuccessToast,
}))
vi.mock('@/shared/hooks', () => ({ useAuth: () => ({ user: null }) }))
vi.mock('@/entities/User', () => ({
  useUpdateUser: () => ({ isPending: false, mutate: vi.fn() }),
  useUploadUserAvatar: () => doubles.uploadAvatar,
}))

import { useProfileSettings } from './useProfileSettings'

const MAX_AVATAR_BYTES = 2 * 1024 * 1024

const makeFile = (type: string, size = 1024) => {
  const file = new File(['x'], 'avatar', { type })
  Object.defineProperty(file, 'size', { value: size })
  return file
}

const changeAvatar = (file: File | undefined) => {
  const { result } = renderHook(() => useProfileSettings())
  act(() => result.current.handleAvatarChange(file))
  return result
}

describe('useProfileSettings — avatar upload', () => {
  afterEach(() => {
    doubles.showApiErrorToast.mockReset()
    doubles.showApiSuccessToast.mockReset()
    doubles.uploadAvatar.mutate.mockReset()
  })

  it('exposes the avatar upload pending state', () => {
    const { result } = renderHook(() => useProfileSettings())
    expect(result.current.isAvatarPending).toBe(true)
  })

  it('ignores a cleared file input', () => {
    changeAvatar(undefined)
    expect(doubles.showApiErrorToast).not.toHaveBeenCalled()
    expect(doubles.uploadAvatar.mutate).not.toHaveBeenCalled()
  })

  it.each(['image/jpeg', 'image/png', 'image/webp'])(
    'uploads a %s image',
    (type) => {
      const file = makeFile(type)
      changeAvatar(file)
      expect(doubles.showApiErrorToast).not.toHaveBeenCalled()
      expect(doubles.uploadAvatar.mutate).toHaveBeenCalledWith(
        file,
        expect.anything(),
      )
    },
  )

  it('toasts once the upload succeeds', () => {
    changeAvatar(makeFile('image/png'))
    const options = doubles.uploadAvatar.mutate.mock.calls[0]?.[1]
    options?.onSuccess?.()
    expect(doubles.showApiSuccessToast).toHaveBeenCalledWith('Avatar updated')
  })

  it('rejects an unsupported image type', () => {
    changeAvatar(makeFile('image/gif'))
    expect(doubles.showApiErrorToast).toHaveBeenCalledTimes(1)
    expect(doubles.uploadAvatar.mutate).not.toHaveBeenCalled()
  })

  it('accepts an image of exactly 2 MB', () => {
    changeAvatar(makeFile('image/png', MAX_AVATAR_BYTES))
    expect(doubles.showApiErrorToast).not.toHaveBeenCalled()
    expect(doubles.uploadAvatar.mutate).toHaveBeenCalledTimes(1)
  })

  it('rejects an image larger than 2 MB', () => {
    changeAvatar(makeFile('image/png', MAX_AVATAR_BYTES + 1))
    expect(doubles.showApiErrorToast).toHaveBeenCalledTimes(1)
    expect(doubles.uploadAvatar.mutate).not.toHaveBeenCalled()
  })
})
