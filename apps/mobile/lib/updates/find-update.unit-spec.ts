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

  it('accepts multi-digit major and patch numbers', () => {
    const release = { ...manifest, version: '10.0.12' }
    expect(findUpdate({ manifest: release, installed: '9.9.9' })).toEqual(release)
  })

  it.each(['v3.10.0', '3.10.0-beta.1', '3.10'])('rejects the version %s', (version) => {
    expect(() => findUpdate({ manifest: { ...manifest, version }, installed: '3.9.2' })).toThrow()
  })

  it('rejects anything that is not a manifest', () => {
    expect(() => findUpdate({ manifest: { message: 'Not Found' }, installed: '3.9.2' })).toThrow()
  })
})
