import { describe, expect, it, vi } from 'vitest'
import {
  guardedWrite,
  type WriteMessages,
  type WriteResult,
} from './guardedWrite'

const messages: WriteMessages = {
  invalid: 'release.error.genresInvalid',
  unconfirmed: 'release.error.genresUnconfirmed',
}
const UPC_TAKEN = { message: 'This UPC is already used by another release' }

const answer = (status: number, data?: unknown, error?: unknown) => () =>
  Promise.resolve<WriteResult>({
    response: new Response(null, { status }),
    data,
    error,
  })
const confirmAll = (data: unknown) => data

describe('guardedWrite: confirmed writes', () => {
  it('returns what confirm makes of a successful answer', async () => {
    const confirm = vi.fn(() => 'confirmed')
    await expect(
      guardedWrite(answer(200, { saved: true }), confirm, messages),
    ).resolves.toBe('confirmed')
    expect(confirm).toHaveBeenCalledWith({ saved: true })
  })

  it('reports an unconfirmed write when confirm rejects the answer', async () => {
    await expect(
      guardedWrite(answer(200, {}), () => undefined, messages),
    ).rejects.toThrow('release.error.genresUnconfirmed')
  })

  it('never confirms an answer that is not ok', async () => {
    const confirm = vi.fn(confirmAll)
    await expect(
      guardedWrite(answer(500, { saved: true }), confirm, messages),
    ).rejects.toThrow('release.error.genresUnconfirmed')
    expect(confirm).not.toHaveBeenCalled()
  })

  it('reports an unconfirmed write when the request itself fails', async () => {
    const send = () => Promise.reject(new Error('network down'))
    await expect(guardedWrite(send, confirmAll, messages)).rejects.toThrow(
      'release.error.genresUnconfirmed',
    )
  })
})

describe('guardedWrite: failed statuses', () => {
  it('explains a missing release', async () => {
    await expect(
      guardedWrite(answer(404), confirmAll, messages),
    ).rejects.toThrow('release.error.gone')
  })

  it('explains an invalid request with the write own message', async () => {
    await expect(
      guardedWrite(answer(400), confirmAll, messages),
    ).rejects.toThrow('release.error.genresInvalid')
  })

  it('reports a stale version when nothing else explains a conflict', async () => {
    await expect(
      guardedWrite(answer(409), confirmAll, messages),
    ).rejects.toThrow('release.error.stale')
  })

  it('prefers the write own conflict message over a stale version', async () => {
    await expect(
      guardedWrite(answer(409, undefined, {}), confirmAll, {
        ...messages,
        conflict: 'release.error.isrcTaken',
      }),
    ).rejects.toThrow('release.error.isrcTaken')
  })

  it('names a duplicate identifier before the write conflict message', async () => {
    await expect(
      guardedWrite(answer(409, undefined, UPC_TAKEN), confirmAll, {
        ...messages,
        conflict: 'release.error.isrcTaken',
      }),
    ).rejects.toThrow('release.error.upcTaken')
  })
})

describe('guardedWrite: status messages of the write', () => {
  it('uses a fixed message for its own status first', async () => {
    await expect(
      guardedWrite(answer(404), confirmAll, {
        ...messages,
        statusMessages: { 404: 'release.error.isrcTaken' },
      }),
    ).rejects.toThrow('release.error.isrcTaken')
  })

  it('reads the error body when the message is a function', async () => {
    const pick = vi.fn(() => 'release.error.upcTaken' as const)
    await expect(
      guardedWrite(answer(422, undefined, UPC_TAKEN), confirmAll, {
        ...messages,
        statusMessages: { 422: pick },
      }),
    ).rejects.toThrow(/^release\.error\.upcTaken$/)
    expect(pick).toHaveBeenCalledWith(UPC_TAKEN)
  })

  it('falls back to the shared handling for other statuses', async () => {
    await expect(
      guardedWrite(answer(400), confirmAll, {
        ...messages,
        statusMessages: { 422: 'release.error.upcTaken' },
      }),
    ).rejects.toThrow('release.error.genresInvalid')
  })
})
