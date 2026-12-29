import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from '@jest/globals'
import { createMulterFileFromPath } from './file-helper'

describe('createMulterFileFromPath', () => {
  let dir: string

  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), 'seed-file-helper-'))
  })

  afterEach(() => {
    rmSync(dir, { recursive: true, force: true })
  })

  const write = (name: string, bytes: string): string => {
    const filePath = join(dir, name)
    writeFileSync(filePath, bytes)
    return filePath
  }

  it('describes an on-disk audio file by path, with its size and an empty buffer', () => {
    const filePath = write('track.mp3', 'ID3-audio-bytes')

    const file = createMulterFileFromPath(filePath, 'audio')

    expect(file).toMatchObject({
      fieldname: 'audio',
      originalname: 'track.mp3',
      filename: 'track.mp3',
      path: filePath,
      mimetype: 'audio/mpeg',
      size: 'ID3-audio-bytes'.length,
    })
    expect(file.buffer).toHaveLength(0)
  })

  it('maps the extension case-insensitively', () => {
    const file = createMulterFileFromPath(write('TRACK.MP3', 'x'), 'audio')

    expect(file.mimetype).toBe('audio/mpeg')
  })

  it.each([
    ['a.ogg', 'audio/ogg'],
    ['a.opus', 'audio/ogg'],
    ['a.wav', 'audio/wav'],
    ['a.webm', 'audio/webm'],
  ])('maps %s to %s', (name, mimetype) => {
    expect(createMulterFileFromPath(write(name, 'x'), 'audio').mimetype).toBe(mimetype)
  })

  it('falls back to application/octet-stream for an unknown extension', () => {
    const file = createMulterFileFromPath(write('a.flac', 'x'), 'audio')

    expect(file.mimetype).toBe('application/octet-stream')
  })
})
