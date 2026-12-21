import { describe, expect, it } from 'vitest'
import { toClientEvent } from './to-client-event.js'

describe('toClientEvent', () => {
  it.each([null, 'text', 42])('ignores a frame whose data is not an object (%s)', (data) => {
    expect(toClientEvent('error', data)).toBeUndefined()
    expect(toClientEvent('text-delta', data)).toBeUndefined()
  })

  it('reads a text delta and ignores one whose text is not a string', () => {
    expect(toClientEvent('text-delta', { text: 'Hi' })).toEqual({ type: 'text-delta', text: 'Hi' })
    expect(toClientEvent('text-delta', { text: 5 })).toBeUndefined()
  })

  it('reads a known state with and without a reason', () => {
    expect(toClientEvent('state', { state: 'operator', reason: 'asked' })).toStrictEqual({
      type: 'state',
      state: 'operator',
      reason: 'asked',
    })
    expect(toClientEvent('state', { state: 'bot', reason: 7 })).toStrictEqual({
      type: 'state',
      state: 'bot',
    })
  })

  it('ignores an unknown state', () => {
    expect(toClientEvent('state', { state: 'sleeping' })).toBeUndefined()
  })

  it('reads a citation, keeping its url only when it is a string', () => {
    expect(
      toClientEvent('citation', { citation: { chunkId: 'a#0', title: 'Terms', url: 'https://x' } }),
    ).toStrictEqual({
      type: 'citation',
      citation: { chunkId: 'a#0', title: 'Terms', url: 'https://x' },
    })
    expect(
      toClientEvent('citation', { citation: { chunkId: 'a#0', title: 'Terms', url: 1 } }),
    ).toStrictEqual({ type: 'citation', citation: { chunkId: 'a#0', title: 'Terms' } })
  })

  it.each([
    ['missing', undefined],
    ['null', null],
    ['not an object', 'a#0'],
    ['without a string chunk id', { chunkId: 1, title: 'Terms' }],
    ['without a chunk id', { title: 'Terms' }],
    ['without a string title', { chunkId: 'a#0', title: 2 }],
  ])('ignores a citation that is %s', (_label, citation) => {
    expect(toClientEvent('citation', { citation })).toBeUndefined()
  })

  it('reads the outcome of a finished turn and whether it was grounded', () => {
    expect(toClientEvent('done', { outcome: 'forwarded', grounded: true })).toEqual({
      type: 'done',
      outcome: 'forwarded',
      grounded: true,
    })
    expect(toClientEvent('done', { outcome: 'fallback', grounded: 'yes' })).toEqual({
      type: 'done',
      outcome: 'fallback',
      grounded: false,
    })
  })

  it('ignores a finished turn with an unknown outcome', () => {
    expect(toClientEvent('done', { outcome: 'exploded', grounded: true })).toBeUndefined()
  })

  it('reads an error code, falling back to unknown', () => {
    expect(toClientEvent('error', { code: 'rate_limited' })).toEqual({
      type: 'error',
      code: 'rate_limited',
    })
    expect(toClientEvent('error', {})).toEqual({ type: 'error', code: 'unknown' })
  })

  it('ignores an unknown event type', () => {
    expect(toClientEvent('ping', { text: 'Hi' })).toBeUndefined()
  })
})
