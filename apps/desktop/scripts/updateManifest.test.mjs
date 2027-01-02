import { describe, expect, it } from 'vitest'
import { buildUpdateManifest } from './updateManifest.mjs'

/** A `.sig` file as `tauri build` writes it: base64 around a minisign signature. */
const signature = (version) =>
  Buffer.from(
    `untrusted comment: signature from tauri secret key\nAAAA\ntrusted comment: timestamp:1\tfile:x${version ? `\tversion:${version}` : ''}\nBBBB\n`,
  ).toString('base64')

const FILES = [
  'Bitrate_3.2.0_amd64.AppImage.sig',
  'Bitrate_3.2.0_amd64.deb.sig',
  'Bitrate-3.2.0-1.x86_64.rpm.sig',
  'Bitrate_3.2.0_aarch64.AppImage.sig',
  'Bitrate_3.2.0_arm64.deb.sig',
  'Bitrate-3.2.0-1.aarch64.rpm.sig',
  'Bitrate_3.2.0_x64-setup.exe.sig',
  'Bitrate_3.2.0_x64_en-US.msi.sig',
  'Bitrate_3.2.0_arm64-setup.exe.sig',
  'Bitrate.app.tar.gz.sig',
]

const input = (files = FILES, signed = '3.2.0') => ({
  tag: 'v3.2.0',
  repository: 'Lordpluha/bitrate',
  signatures: Object.fromEntries(files.map((name) => [name, signature(signed)])),
})

describe('buildUpdateManifest', () => {
  it('lists every installer under the target the updater looks up', () => {
    const { version, platforms } = buildUpdateManifest(input())
    expect(version).toBe('3.2.0')
    expect(Object.keys(platforms).sort()).toEqual([
      'darwin-aarch64',
      'darwin-aarch64-app',
      'darwin-x86_64',
      'darwin-x86_64-app',
      'linux-aarch64',
      'linux-aarch64-appimage',
      'linux-aarch64-deb',
      'linux-aarch64-rpm',
      'linux-x86_64',
      'linux-x86_64-appimage',
      'linux-x86_64-deb',
      'linux-x86_64-rpm',
      'windows-aarch64',
      'windows-aarch64-nsis',
      'windows-x86_64',
      'windows-x86_64-msi',
      'windows-x86_64-nsis',
    ])
    expect(platforms['linux-x86_64-deb']).toEqual({
      url: 'https://github.com/Lordpluha/bitrate/releases/download/v3.2.0/Bitrate_3.2.0_amd64.deb',
      signature: signature('3.2.0'),
    })
  })

  it('keeps each Windows architecture on its own installer', () => {
    const { platforms } = buildUpdateManifest(input())
    expect(platforms['windows-x86_64'].url).toMatch(/_x64-setup\.exe$/)
    expect(platforms['windows-aarch64'].url).toMatch(/_arm64-setup\.exe$/)
  })

  it('keeps each Linux architecture on its own packages', () => {
    const { platforms } = buildUpdateManifest(input())
    expect(platforms['linux-x86_64'].url).toMatch(/_amd64\.AppImage$/)
    expect(platforms['linux-aarch64'].url).toMatch(/_aarch64\.AppImage$/)
    expect(platforms['linux-aarch64-deb'].url).toMatch(/_arm64\.deb$/)
    expect(platforms['linux-aarch64-rpm'].url).toMatch(/\.aarch64\.rpm$/)
  })

  it('serves the universal macOS package to Apple silicon and Intel alike', () => {
    const { platforms } = buildUpdateManifest(input())
    expect(platforms['darwin-x86_64']).toEqual(platforms['darwin-aarch64'])
  })

  it('refuses a release with a missing installer', () => {
    expect(() => buildUpdateManifest(input(FILES.slice(1)))).toThrow(/AppImage/)
  })

  it.each(FILES.filter((name) => /arm64|aarch64/.test(name)))(
    'does not let an x64 installer stand in for a missing %s',
    (missing) => {
      const files = FILES.filter((name) => name !== missing)
      expect(() => buildUpdateManifest(input(files))).toThrow(/no signed arm64/)
    },
  )

  it('refuses signatures the app would reject: another version or none', () => {
    expect(() => buildUpdateManifest(input(FILES, '3.1.0'))).toThrow(/3\.2\.0/)
    expect(() => buildUpdateManifest(input(FILES, null))).toThrow(/3\.2\.0/)
  })
})
