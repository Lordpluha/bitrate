import { act, renderHook } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useCreateReleaseAction } from './useCreateReleaseAction'

const mutation = vi.hoisted(() => ({
  mutateAsync:
    vi.fn<
      (input: { title: string; type: string }) => Promise<{ id: string }>
    >(),
  reset: vi.fn(),
  error: null as Error | null,
}))
const navigate = vi.hoisted(() => vi.fn<(options: object) => Promise<void>>())

vi.mock('@entities/release', () => ({ useCreateRelease: () => mutation }))
vi.mock('@tanstack/react-router', () => ({ useNavigate: () => navigate }))

const target = (releaseId: string) => ({
  to: '/dashboard/music/$releaseId',
  params: { releaseId },
})

beforeEach(() => {
  mutation.mutateAsync.mockReset().mockResolvedValue({ id: 'release-1' })
  mutation.reset.mockReset()
  mutation.error = null
  navigate.mockReset().mockResolvedValue(undefined)
})

describe('useCreateReleaseAction', () => {
  it('starts idle and exposes the mutation error', () => {
    mutation.error = new Error('boom')
    const { result } = renderHook(() => useCreateReleaseAction('artist-1'))
    expect(result.current.pending).toBe(false)
    expect(result.current.navigationFailed).toBe(false)
    expect(result.current.error).toBe(mutation.error)
  })

  it('creates an untitled single and opens it', async () => {
    const { result } = renderHook(() => useCreateReleaseAction('artist-1'))
    await act(() => result.current.create())
    expect(mutation.mutateAsync).toHaveBeenCalledWith({
      title: 'Untitled release',
      type: 'SINGLE',
    })
    expect(navigate).toHaveBeenCalledWith(target('release-1'))
    expect(mutation.reset).toHaveBeenCalled()
    expect(result.current.pending).toBe(false)
  })

  it('names a compilation as one', async () => {
    const { result } = renderHook(() =>
      useCreateReleaseAction('artist-1', 'COMPILATION'),
    )
    await act(() => result.current.create())
    expect(mutation.mutateAsync).toHaveBeenCalledWith({
      title: 'Untitled compilation',
      type: 'COMPILATION',
    })
  })

  it('shows pending while creating and ignores a second click', async () => {
    let resolve: (value: { id: string }) => void = () => {}
    mutation.mutateAsync.mockReturnValue(
      new Promise((done) => {
        resolve = done
      }),
    )
    const { result } = renderHook(() => useCreateReleaseAction('artist-1'))
    let first: Promise<void> = Promise.resolve()
    act(() => {
      first = result.current.create()
    })
    expect(result.current.pending).toBe(true)
    await act(() => result.current.create())
    expect(mutation.mutateAsync).toHaveBeenCalledTimes(1)
    await act(async () => {
      resolve({ id: 'release-1' })
      await first
    })
    expect(result.current.pending).toBe(false)
    await act(() => result.current.create())
    expect(mutation.mutateAsync).toHaveBeenCalledTimes(2)
  })

  it('reports nothing when creation itself fails, and allows a retry', async () => {
    mutation.mutateAsync.mockRejectedValueOnce(new Error('offline'))
    const { result } = renderHook(() => useCreateReleaseAction('artist-1'))
    await act(() => result.current.create())
    expect(result.current.navigationFailed).toBe(false)
    expect(result.current.pending).toBe(false)
    expect(navigate).not.toHaveBeenCalled()
    await act(() => result.current.create())
    expect(navigate).toHaveBeenCalledWith(target('release-1'))
  })

  it('retries a failed navigation without creating the draft again', async () => {
    navigate.mockRejectedValueOnce(new Error('chunk'))
    const { result } = renderHook(() => useCreateReleaseAction('artist-1'))
    await act(() => result.current.create())
    expect(result.current.navigationFailed).toBe(true)
    expect(result.current.pending).toBe(false)
    expect(mutation.reset).not.toHaveBeenCalled()

    await act(() => result.current.create())
    expect(mutation.mutateAsync).toHaveBeenCalledTimes(1)
    expect(navigate).toHaveBeenLastCalledWith(target('release-1'))
    expect(result.current.navigationFailed).toBe(false)

    mutation.mutateAsync.mockResolvedValue({ id: 'release-2' })
    await act(() => result.current.create())
    expect(mutation.mutateAsync).toHaveBeenCalledTimes(2)
    expect(navigate).toHaveBeenLastCalledWith(target('release-2'))
  })

  it('dismisses a navigation failure and resets the mutation', async () => {
    navigate.mockRejectedValueOnce(new Error('chunk'))
    const { result } = renderHook(() => useCreateReleaseAction('artist-1'))
    await act(() => result.current.create())
    act(() => result.current.dismiss())
    expect(mutation.reset).toHaveBeenCalledTimes(1)
    expect(result.current.navigationFailed).toBe(false)
  })
})
