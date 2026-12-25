import { act } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  cancelPremiere,
  publishRelease,
  republishRelease,
  reviseRelease,
  saveRights,
  saveSplits,
  saveTrackIsrc,
  submitRelease,
  unpublishRelease,
  withdrawRelease,
} from './rights'
import {
  useCancelPremiere,
  usePublishRelease,
  useRepublishRelease,
  useReviseRelease,
  useSaveRights,
  useSaveSplits,
  useSaveTrackIsrc,
  useSubmitRelease,
  useUnpublishRelease,
  useWithdrawRelease,
} from './useReleaseRights'
import {
  artistId,
  isInvalidated,
  releaseId,
  renderWithClient,
  seed,
  type Write,
  type WriteHook,
} from './useReleaseRights.fixture'
import { releaseWorkspaceKey } from './useReleaseWorkspace'

vi.mock('./rights', () => ({
  cancelPremiere: vi.fn(),
  publishRelease: vi.fn(),
  republishRelease: vi.fn(),
  reviseRelease: vi.fn(),
  saveRights: vi.fn(),
  saveSplits: vi.fn(),
  saveTrackIsrc: vi.fn(),
  submitRelease: vi.fn(),
  unpublishRelease: vi.fn(),
  withdrawRelease: vi.fn(),
}))

const cases: [string, WriteHook, Write][] = [
  ['useSaveRights', useSaveRights, saveRights],
  ['useSaveSplits', useSaveSplits, saveSplits],
  ['useSaveTrackIsrc', useSaveTrackIsrc, saveTrackIsrc],
  ['useSubmitRelease', useSubmitRelease, submitRelease],
  ['useWithdrawRelease', useWithdrawRelease, withdrawRelease],
  ['useReviseRelease', useReviseRelease, reviseRelease],
  ['usePublishRelease', usePublishRelease, publishRelease],
  ['useCancelPremiere', useCancelPremiere, cancelPremiere],
  ['useUnpublishRelease', useUnpublishRelease, unpublishRelease],
  ['useRepublishRelease', useRepublishRelease, republishRelease],
]

beforeEach(() => {
  vi.clearAllMocks()
})

describe.each(cases)('%s', (_name, useWrite, write) => {
  it('sends its own write and refreshes the release workspace', async () => {
    const request = { id: releaseId, input: { note: 'x' } }
    vi.mocked(write).mockResolvedValue('confirmed')
    const workspace = releaseWorkspaceKey(artistId, releaseId)
    const { client, result } = renderWithClient(() => useWrite(artistId))
    seed(client, [workspace])

    let answer: unknown
    await act(async () => {
      answer = await result.current.mutateAsync(request as never)
    })

    expect(answer).toBe('confirmed')
    expect(write).toHaveBeenCalledOnce()
    expect(vi.mocked(write).mock.calls[0]?.[0]).toEqual(request)
    expect(isInvalidated(client, workspace)).toBe(true)
  })
})
