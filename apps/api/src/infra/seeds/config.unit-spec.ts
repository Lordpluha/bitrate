import { describe, expect, it } from '@jest/globals'
import config from './config'

describe('NCS seed config', () => {
  it('clears existing data before an import by default', () => {
    expect(config.clearBeforeImport).toBe(true)
  })

  it('targets 320 kbps MP3 audio with JPEG covers', () => {
    expect(config.fileFormat).toEqual({ audio: 'mp3', cover: 'jpg', bitrate: 320, codec: 'mp3' })
  })
})
