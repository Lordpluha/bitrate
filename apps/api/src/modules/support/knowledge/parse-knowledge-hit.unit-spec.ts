import { describe, expect, it } from '@jest/globals'
import { parseKnowledgeHit } from './parse-knowledge-hit'

const payload = { chunkId: 'listener/en/a.md#0', title: 'Playlists', text: 'How to share' }

describe('parseKnowledgeHit', () => {
  it('turns a point without a URL into a hit without one', () => {
    const hit = parseKnowledgeHit({ score: 0.8, payload })

    expect(hit).toEqual({ ...payload, score: 0.8 })
    expect(hit).not.toHaveProperty('url')
  })

  it('keeps the public URL of a point that has one', () => {
    const url = 'https://bitrate.me/legal/terms'

    expect(parseKnowledgeHit({ score: 0.5, payload: { ...payload, url } })).toEqual({
      ...payload,
      url,
      score: 0.5,
    })
  })

  it('accepts chunk ids and titles longer than one character', () => {
    const hit = parseKnowledgeHit({ score: 1, payload: { ...payload, chunkId: 'ab', title: 'cd' } })

    expect(hit).toMatchObject({ chunkId: 'ab', title: 'cd' })
  })

  it('rejects a point without a payload', () => {
    expect(parseKnowledgeHit({ score: 0.9 })).toBeUndefined()
  })

  it('rejects a payload with an empty chunk id', () => {
    expect(parseKnowledgeHit({ score: 0.9, payload: { ...payload, chunkId: '' } })).toBeUndefined()
  })

  it('rejects a payload with an empty title', () => {
    expect(parseKnowledgeHit({ score: 0.9, payload: { ...payload, title: '' } })).toBeUndefined()
  })

  it('rejects a payload without text', () => {
    expect(
      parseKnowledgeHit({ score: 0.9, payload: { chunkId: 'a#0', title: 'A' } }),
    ).toBeUndefined()
  })
})
