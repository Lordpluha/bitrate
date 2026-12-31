import { describe, expect, it } from '@jest/globals'
import { generationRootOfKey, getAudioGenerationRoot } from './audio-storage-keys'

describe('audio storage keys', () => {
  it('creates a deterministic path-safe generation without exposing the source name', () => {
    const root = getAudioGenerationRoot('track-1', '../../private source.mp3')

    expect(root).toMatch(/^tracks\/track-1\/generations\/[a-f0-9]{16}$/)
    expect(root).not.toContain('private source')
  })

  it('puts a salted generation of the same source in its own folder (#744)', () => {
    const plain = getAudioGenerationRoot('track-1', 'source.mp3')
    const salted = getAudioGenerationRoot('track-1', 'source.mp3', 'a1b2c3d4e5f60718')

    expect(salted).toBe(`${plain}-a1b2c3d4e5f60718`)
    expect(getAudioGenerationRoot('track-1', 'source.mp3', '../x')).toBe(plain)
  })

  it('reads the generation root back from a stored rendition key', () => {
    expect(generationRootOfKey('tracks/t1/generations/abc-0123/cmaf/128.m4a')).toBe(
      'tracks/t1/generations/abc-0123',
    )
    expect(generationRootOfKey('masters/source.mp3')).toBeNull()
  })
})
