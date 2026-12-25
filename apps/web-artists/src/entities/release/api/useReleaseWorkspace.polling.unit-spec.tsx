import { act } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  artistId,
  releaseId,
  renderWithClient,
} from './useReleaseRights.fixture'
import { useReleaseWorkspace } from './useReleaseWorkspace'
import { answer, workspaceBody } from './useReleaseWorkspace.fixture'

const get = vi.hoisted(() => vi.fn())
vi.mock('@shared/api/fetchClient', () => ({ clientFetchClient: { GET: get } }))

const POLL_MS = 5_000

const advance = (ms: number) =>
  act(async () => {
    await vi.advanceTimersByTimeAsync(ms)
  })

async function mountLoaded() {
  const rendered = renderWithClient(() =>
    useReleaseWorkspace(artistId, releaseId),
  )
  await advance(10)
  expect(rendered.result.current.isSuccess).toBe(true)
  return rendered
}

beforeEach(() => {
  get.mockReset()
  vi.useFakeTimers()
})

afterEach(() => {
  vi.useRealTimers()
})

describe('useReleaseWorkspace polling', () => {
  it('re-reads a release that is publishing every five seconds', async () => {
    get.mockResolvedValue(answer(200, workspaceBody('PUBLISHING')))
    await mountLoaded()
    await advance(POLL_MS - 100)
    expect(get).toHaveBeenCalledTimes(1)
    await advance(100)
    expect(get).toHaveBeenCalledTimes(2)
  })

  it('stops reading once the release leaves publishing', async () => {
    get
      .mockResolvedValueOnce(answer(200, workspaceBody('PUBLISHING')))
      .mockResolvedValue(answer(200, workspaceBody('RELEASED')))
    await mountLoaded()
    await advance(POLL_MS)
    await advance(POLL_MS * 3)
    expect(get).toHaveBeenCalledTimes(2)
  })

  it('does not poll a release in any other status', async () => {
    get.mockResolvedValue(answer(200, workspaceBody('DRAFT')))
    await mountLoaded()
    await advance(POLL_MS * 3)
    expect(get).toHaveBeenCalledOnce()
  })

  it('does not poll a release that failed to load', async () => {
    get.mockResolvedValue(answer(500, undefined))
    renderWithClient(() => useReleaseWorkspace(artistId, releaseId))
    await advance(POLL_MS * 3)
    expect(get).toHaveBeenCalledOnce()
  })
})
