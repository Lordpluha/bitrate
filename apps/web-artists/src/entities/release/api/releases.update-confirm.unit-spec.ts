import type { ApiSchemas } from '@bitrate/contracts'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  expectedUpdatedAt,
  id,
  otherId,
  release,
  respond,
} from './contributors.fixture'
import { updateRelease } from './releases'

const UNCONFIRMED = 'release.error.updateUnconfirmed'
const update = (
  patch: Omit<ApiSchemas['UpdateReleaseDto'], 'expectedUpdatedAt'>,
) => updateRelease({ id, input: { ...patch, expectedUpdatedAt } })

afterEach(() => {
  vi.restoreAllMocks()
})

describe('updateRelease: confirming the saved draft', () => {
  it('rejects a different release', async () => {
    respond('PATCH', 200, { ...release, id: otherId })
    await expect(update({})).rejects.toThrow(UNCONFIRMED)
  })

  it('rejects a release that is no longer a draft', async () => {
    respond('PATCH', 200, { ...release, status: 'SUBMITTED' })
    await expect(update({})).rejects.toThrow(UNCONFIRMED)
  })

  it('confirms fields the patch leaves out whatever they hold', async () => {
    const saved = { ...release, upc: '123456789012' }
    respond('PATCH', 200, saved)
    await expect(update({})).resolves.toEqual(saved)
  })

  it('rejects a title other than the trimmed one sent', async () => {
    respond('PATCH', 200, release)
    await expect(update({ title: 'Stone Ocean' })).rejects.toThrow(UNCONFIRMED)
  })

  it('confirms a schedule written in another offset', async () => {
    const saved = { ...release, scheduledAt: '2027-01-01T08:00:00.000Z' }
    respond('PATCH', 200, saved)
    await expect(
      update({ scheduledAt: '2027-01-01T10:00:00+02:00' }),
    ).resolves.toEqual(saved)
  })

  it('confirms a cleared schedule', async () => {
    respond('PATCH', 200, release)
    await expect(update({ scheduledAt: null })).resolves.toEqual(release)
  })

  it('rejects a schedule that was not cleared', async () => {
    respond('PATCH', 200, {
      ...release,
      scheduledAt: '2027-01-01T08:00:00.000Z',
    })
    await expect(update({ scheduledAt: null })).rejects.toThrow(UNCONFIRMED)
  })

  it('rejects a schedule that was cleared instead of set', async () => {
    respond('PATCH', 200, release)
    await expect(
      update({ scheduledAt: '2027-01-01T08:00:00.000Z' }),
    ).rejects.toThrow(UNCONFIRMED)
  })

  it('rejects a different schedule', async () => {
    respond('PATCH', 200, {
      ...release,
      scheduledAt: '2027-02-01T08:00:00.000Z',
    })
    await expect(
      update({ scheduledAt: '2027-01-01T08:00:00.000Z' }),
    ).rejects.toThrow(UNCONFIRMED)
  })

  it('confirms the trimmed UPC', async () => {
    const saved = { ...release, upc: '123456789012' }
    respond('PATCH', 200, saved)
    await expect(update({ upc: ' 123456789012 ' })).resolves.toEqual(saved)
  })

  it('confirms a cleared UPC', async () => {
    respond('PATCH', 200, release)
    await expect(update({ upc: null })).resolves.toEqual(release)
  })

  it('rejects a UPC other than the one sent', async () => {
    respond('PATCH', 200, { ...release, upc: '999999999999' })
    await expect(update({ upc: '123456789012' })).rejects.toThrow(UNCONFIRMED)
  })
})
