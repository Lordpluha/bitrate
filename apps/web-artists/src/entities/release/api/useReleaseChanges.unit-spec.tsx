import { act, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  getReleaseChanges,
  submitReleaseChanges,
  withdrawReleaseChanges,
} from './changes'
import { change, releaseId, requestId } from './changes.fixture'
import {
  useReleaseChanges,
  useSubmitReleaseChanges,
  useWithdrawReleaseChanges,
} from './useReleaseChanges'
import {
  artistId,
  isInvalidated,
  renderWithClient,
  seed,
  type Write,
  type WriteHook,
} from './useReleaseRights.fixture'
import { releaseWorkspaceKey } from './useReleaseWorkspace'

vi.mock('./changes', () => ({
  getReleaseChanges: vi.fn(),
  submitReleaseChanges: vi.fn(),
  withdrawReleaseChanges: vi.fn(),
}))

const listed = [{ ...change, reviewerMessage: null }]
const changesKey = ['releases', artistId, 'changes', releaseId]

beforeEach(() => {
  vi.clearAllMocks()
})

describe('useReleaseChanges', () => {
  it('reads the changes of the release and caches them under its changes scope', async () => {
    vi.mocked(getReleaseChanges).mockResolvedValue(listed)
    const { client, result } = renderWithClient(() =>
      useReleaseChanges(artistId, releaseId),
    )

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(result.current.data).toEqual(listed)
    expect(getReleaseChanges).toHaveBeenCalledWith(
      releaseId,
      expect.any(AbortSignal),
    )
    expect(client.getQueryData(changesKey)).toEqual(listed)
  })

  it('is read again when the artist changes listing is refreshed', async () => {
    vi.mocked(getReleaseChanges).mockResolvedValue(listed)
    const { client, result } = renderWithClient(() =>
      useReleaseChanges(artistId, releaseId),
    )
    await waitFor(() => expect(result.current.isSuccess).toBe(true))

    await act(() =>
      client.invalidateQueries({ queryKey: ['releases', artistId, 'changes'] }),
    )

    expect(getReleaseChanges).toHaveBeenCalledTimes(2)
  })

  it('reads nothing while disabled', async () => {
    vi.mocked(getReleaseChanges).mockResolvedValue(listed)
    const { result } = renderWithClient(() =>
      useReleaseChanges(artistId, releaseId, false),
    )
    await act(() => Promise.resolve())
    expect(result.current.fetchStatus).toBe('idle')
    expect(getReleaseChanges).not.toHaveBeenCalled()
  })

  it('fails once without retrying', async () => {
    vi.mocked(getReleaseChanges).mockRejectedValue(
      new Error('releaseChanges.error.load'),
    )
    const { result } = renderWithClient(() =>
      useReleaseChanges(artistId, releaseId),
    )

    await waitFor(() => expect(result.current.isError).toBe(true))
    expect(result.current.error?.message).toBe('releaseChanges.error.load')
    expect(getReleaseChanges).toHaveBeenCalledOnce()
  })
})

const writes: [string, WriteHook, Write][] = [
  ['useSubmitReleaseChanges', useSubmitReleaseChanges, submitReleaseChanges],
  [
    'useWithdrawReleaseChanges',
    useWithdrawReleaseChanges,
    withdrawReleaseChanges,
  ],
]

describe.each(writes)('%s', (_name, useWrite, write) => {
  it('sends its own write and refreshes the release and its changes', async () => {
    const request = { id: releaseId, requestId }
    vi.mocked(write).mockResolvedValue('confirmed')
    const workspace = releaseWorkspaceKey(artistId, releaseId)
    const { client, result } = renderWithClient(() => useWrite(artistId))
    seed(client, [workspace, changesKey])

    await act(async () => {
      await result.current.mutateAsync(request as never)
    })

    expect(write).toHaveBeenCalledOnce()
    expect(vi.mocked(write).mock.calls[0]?.[0]).toEqual(request)
    expect(isInvalidated(client, workspace)).toBe(true)
    expect(isInvalidated(client, changesKey)).toBe(true)
  })
})
