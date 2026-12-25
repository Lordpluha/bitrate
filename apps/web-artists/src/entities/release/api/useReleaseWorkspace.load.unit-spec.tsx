import { waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { releaseWorkspaceSchema } from '../model/workspace.schema'
import {
  artistId,
  otherReleaseId,
  releaseId,
  renderWithClient,
} from './useReleaseRights.fixture'
import { releaseWorkspaceKey, useReleaseWorkspace } from './useReleaseWorkspace'
import { answer, workspaceBody } from './useReleaseWorkspace.fixture'

const get = vi.hoisted(() => vi.fn())
vi.mock('@shared/api/fetchClient', () => ({ clientFetchClient: { GET: get } }))

const mount = () =>
  renderWithClient(() => useReleaseWorkspace(artistId, releaseId))

async function failure() {
  const { result } = mount()
  await waitFor(() => expect(result.current.isError).toBe(true))
  expect(get).toHaveBeenCalledOnce()
  return result.current.error?.message
}

beforeEach(() => {
  get.mockReset()
})

describe('releaseWorkspaceKey', () => {
  it('sits inside the artist music scope', () => {
    expect(releaseWorkspaceKey(artistId, releaseId)).toEqual([
      'releases',
      artistId,
      'workspace',
      releaseId,
    ])
  })
})

describe('useReleaseWorkspace', () => {
  it('reads the workspace of the release and caches it under its key', async () => {
    get.mockResolvedValue(answer(200, workspaceBody()))
    const { client, result } = mount()

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    const expected = releaseWorkspaceSchema.parse(workspaceBody())
    expect(result.current.data).toEqual(expected)
    expect(get).toHaveBeenCalledWith(
      '/api/v1/artists/me/releases/{id}/workspace',
      { params: { path: { id: releaseId } }, signal: expect.any(AbortSignal) },
    )
    expect(
      client.getQueryData(releaseWorkspaceKey(artistId, releaseId)),
    ).toEqual(expected)
  })

  it('reports a release that is gone', async () => {
    get.mockResolvedValue(answer(404, undefined))
    expect(await failure()).toBe('release.error.gone')
  })

  it('reports a failed response even with a valid body', async () => {
    get.mockResolvedValue(answer(500, workspaceBody()))
    expect(await failure()).toBe('release.error.loadWorkspace')
  })

  it('reports a body that does not match the contract', async () => {
    get.mockResolvedValue(answer(200, { ...workspaceBody(), trackCount: -1 }))
    expect(await failure()).toBe('release.error.loadWorkspace')
  })

  it('reports the workspace of another release', async () => {
    get.mockResolvedValue(answer(200, workspaceBody('DRAFT', otherReleaseId)))
    expect(await failure()).toBe('release.error.loadWorkspace')
  })
})
