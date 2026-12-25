import { act } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  removeCover,
  removeTrack,
  renameTrack,
  reorderTracks,
  uploadCover,
  uploadTrack,
} from './media'
import {
  useRemoveCover,
  useRemoveTrack,
  useRenameTrack,
  useReorderTracks,
  useUploadCover,
  useUploadTrack,
} from './useReleaseMedia'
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

vi.mock('./media', () => ({
  removeCover: vi.fn(),
  removeTrack: vi.fn(),
  renameTrack: vi.fn(),
  reorderTracks: vi.fn(),
  uploadCover: vi.fn(),
  uploadTrack: vi.fn(),
}))

const cases: [string, WriteHook, Write][] = [
  ['useUploadCover', useUploadCover, uploadCover],
  ['useRemoveCover', useRemoveCover, removeCover],
  ['useUploadTrack', useUploadTrack, uploadTrack],
  ['useRemoveTrack', useRemoveTrack, removeTrack],
  ['useRenameTrack', useRenameTrack, renameTrack],
  ['useReorderTracks', useReorderTracks, reorderTracks],
]

beforeEach(() => {
  vi.clearAllMocks()
})

describe.each(cases)('%s', (_name, useWrite, write) => {
  it('sends its own media write and refreshes the release workspace', async () => {
    const request = {
      id: releaseId,
      expectedUpdatedAt: '2026-11-02T10:00:00.000Z',
    }
    vi.mocked(write).mockResolvedValue('confirmed')
    const workspace = releaseWorkspaceKey(artistId, releaseId)
    const { client, result } = renderWithClient(() => useWrite(artistId))
    seed(client, [workspace, ['releases', artistId, 'catalogue']])

    let answer: unknown
    await act(async () => {
      answer = await result.current.mutateAsync(request as never)
    })

    expect(answer).toBe('confirmed')
    expect(write).toHaveBeenCalledOnce()
    expect(vi.mocked(write).mock.calls[0]?.[0]).toEqual(request)
    expect(isInvalidated(client, workspace)).toBe(true)
    expect(isInvalidated(client, ['releases', artistId, 'catalogue'])).toBe(
      true,
    )
  })
})
