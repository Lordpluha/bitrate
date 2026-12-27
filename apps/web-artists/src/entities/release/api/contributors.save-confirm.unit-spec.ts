import { afterEach, describe, expect, it, vi } from 'vitest'
import { type ContributorRequest, saveContributor } from './contributors'
import {
  contributorId,
  expectedUpdatedAt,
  id,
  otherId,
  participant,
  release,
  respond,
} from './contributors.fixture'

const input: ContributorRequest['input'] = {
  displayName: 'Johnny Joestar',
  roles: ['PERFORMER', 'PRODUCER'],
  expectedUpdatedAt,
}
const UNCONFIRMED = 'release.error.contributorUnconfirmed'

function editWith(
  body: unknown,
  values: Partial<ContributorRequest['input']> = {},
) {
  respond('PATCH', 200, body)
  return saveContributor({ id, input: { ...input, ...values } }, contributorId)
}

afterEach(() => {
  vi.restoreAllMocks()
})

describe('saveContributor confirmation', () => {
  it('confirms a write that echoes the saved values on a newer draft', async () => {
    await expect(editWith({ release, participant })).resolves.toEqual({
      release,
      participant,
    })
  })

  it('rejects a body that does not match the contract', async () => {
    await expect(editWith({ participant })).rejects.toThrow(UNCONFIRMED)
  })

  it('rejects a participant that breaks the contributor rules', async () => {
    await expect(
      editWith(
        { release, participant: { ...participant, roles: [] } },
        { roles: [] },
      ),
    ).rejects.toThrow(UNCONFIRMED)
  })

  it('rejects a result for another release', async () => {
    await expect(
      editWith({ release: { ...release, id: otherId }, participant }),
    ).rejects.toThrow(UNCONFIRMED)
  })

  it('rejects a release that is no longer a draft', async () => {
    await expect(
      editWith({ release: { ...release, status: 'SUBMITTED' }, participant }),
    ).rejects.toThrow(UNCONFIRMED)
  })

  it.each([
    ['the same', expectedUpdatedAt],
    ['an older', '2026-10-05T14:50:29.000Z'],
  ])('rejects %s release version', async (_label, updatedAt) => {
    await expect(
      editWith({ release: { ...release, updatedAt }, participant }),
    ).rejects.toThrow(UNCONFIRMED)
  })

  it('compares the saved name with the trimmed input', async () => {
    await expect(
      editWith({ release, participant }, { displayName: '  Johnny Joestar  ' }),
    ).resolves.toMatchObject({ participant })
  })

  it('rejects a participant with a different name', async () => {
    await expect(
      editWith({
        release,
        participant: { ...participant, displayName: 'Gyro' },
      }),
    ).rejects.toThrow(UNCONFIRMED)
  })

  it('rejects a participant with extra roles', async () => {
    await expect(
      editWith({ release, participant }, { roles: ['PERFORMER'] }),
    ).rejects.toThrow(UNCONFIRMED)
  })

  it('rejects a participant missing one of the saved roles', async () => {
    await expect(
      editWith({
        release,
        participant: { ...participant, roles: ['PERFORMER', 'COMPOSER'] },
      }),
    ).rejects.toThrow(UNCONFIRMED)
  })
})
