import { act, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  type ContributorRequest,
  creditSelf,
  removeContributor,
  saveContributor,
} from './contributors'
import { contributorId, expectedUpdatedAt, id } from './contributors.fixture'
import {
  useCreditSelf,
  useRemoveContributor,
  useSaveContributor,
} from './useContributor'
import {
  artistId,
  isInvalidated,
  otherArtistId,
  renderWithClient,
  seed,
  type Write,
  type WriteHook,
} from './useReleaseRights.fixture'
import { releaseWorkspaceKey } from './useReleaseWorkspace'

vi.mock('./contributors', () => ({
  creditSelf: vi.fn(),
  getContributor: vi.fn(),
  removeContributor: vi.fn(),
  saveContributor: vi.fn(),
}))

const request: ContributorRequest = {
  id,
  input: {
    displayName: 'Johnny Joestar',
    roles: ['PERFORMER'],
    expectedUpdatedAt,
  },
}
const artistScope = ['releases', artistId, 'catalogue']
const otherArtist = ['releases', otherArtistId, 'catalogue']

beforeEach(() => {
  vi.clearAllMocks()
})

describe('useSaveContributor', () => {
  it.each([
    ['adds a new contributor', undefined],
    ['edits the given contributor', contributorId],
  ])('%s and refreshes the artist music', async (_label, editing) => {
    vi.mocked(saveContributor).mockResolvedValue('saved' as never)
    const { client, result } = renderWithClient(() =>
      useSaveContributor(artistId, editing),
    )
    seed(client, [artistScope, otherArtist])

    let answer: unknown
    await act(async () => {
      answer = await result.current.mutateAsync(request)
    })

    expect(answer).toBe('saved')
    expect(saveContributor).toHaveBeenCalledWith(request, editing)
    expect(isInvalidated(client, artistScope)).toBe(true)
    expect(isInvalidated(client, otherArtist)).toBe(false)
  })

  it('fails once without retrying or refreshing anything', async () => {
    vi.mocked(saveContributor).mockRejectedValue(
      new Error('release.error.stale'),
    )
    const { client, result } = renderWithClient(() =>
      useSaveContributor(artistId, contributorId),
    )
    seed(client, [artistScope])

    act(() => {
      result.current.mutate(request)
    })

    await waitFor(() => expect(result.current.isError).toBe(true))
    expect(saveContributor).toHaveBeenCalledOnce()
    expect(isInvalidated(client, artistScope)).toBe(false)
  })
})

const writes: [string, WriteHook, Write][] = [
  ['useRemoveContributor', useRemoveContributor, removeContributor],
  ['useCreditSelf', useCreditSelf, creditSelf],
]

describe.each(writes)('%s', (_name, useWrite, write) => {
  it('sends its own write and refreshes the release workspace', async () => {
    const writeRequest = { id, contributorId, expectedUpdatedAt }
    vi.mocked(write).mockResolvedValue('confirmed')
    const workspace = releaseWorkspaceKey(artistId, id)
    const { client, result } = renderWithClient(() => useWrite(artistId))
    seed(client, [workspace])

    await act(async () => {
      await result.current.mutateAsync(writeRequest as never)
    })

    expect(write).toHaveBeenCalledOnce()
    expect(vi.mocked(write).mock.calls[0]?.[0]).toEqual(writeRequest)
    expect(isInvalidated(client, workspace)).toBe(true)
  })
})
