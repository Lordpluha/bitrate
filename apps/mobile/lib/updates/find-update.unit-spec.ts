import { findUpdate } from './find-update'

const releases = 'https://github.com/owner/repo/releases'
const manifest = {
  version: '3.10.0',
  url: `${releases}/download/v3.10.0/Bitrate-3.10.0-android.apk`,
  notes: `${releases}/tag/v3.10.0`,
}

describe('findUpdate', () => {
  it.each(['3.9.2', '3.9', '2.99.99'])('offers a newer release to %s', (installed) => {
    expect(findUpdate({ manifest, installed })).toEqual(manifest)
  })

  it.each(['3.10.0', '3.10.1', '4.0.0'])('offers nothing to %s', (installed) => {
    expect(findUpdate({ manifest, installed })).toBeNull()
  })

  it('rejects anything that is not a manifest', () => {
    expect(() => findUpdate({ manifest: { message: 'Not Found' }, installed: '3.9.2' })).toThrow()
  })
})
