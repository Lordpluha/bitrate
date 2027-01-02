/**
 * Each installer's file name and the updater targets it serves. `{os}-{arch}-{installer}` is
 * looked up first; the bare `{os}-{arch}` covers a build that does not know how it was installed.
 * The names carry the architecture, so the x64 and ARM64 installers never stand in for each
 * other. Linux spells ARM64 `aarch64` in AppImage and .rpm names and `arm64` in .deb ones.
 * The macOS package is universal: Apple silicon and Intel Macs update from it.
 */
const INSTALLERS = [
  {
    label: 'x64 .AppImage',
    pattern: /_amd64\.AppImage$/,
    targets: ['linux-x86_64-appimage', 'linux-x86_64'],
  },
  { label: 'x64 .deb', pattern: /_amd64\.deb$/, targets: ['linux-x86_64-deb'] },
  { label: 'x64 .rpm', pattern: /\.x86_64\.rpm$/, targets: ['linux-x86_64-rpm'] },
  {
    label: 'arm64 .AppImage',
    pattern: /_aarch64\.AppImage$/,
    targets: ['linux-aarch64-appimage', 'linux-aarch64'],
  },
  { label: 'arm64 .deb', pattern: /_arm64\.deb$/, targets: ['linux-aarch64-deb'] },
  { label: 'arm64 .rpm', pattern: /\.aarch64\.rpm$/, targets: ['linux-aarch64-rpm'] },
  {
    label: 'x64 -setup.exe',
    pattern: /_x64-setup\.exe$/,
    targets: ['windows-x86_64-nsis', 'windows-x86_64'],
  },
  { label: 'x64 .msi', pattern: /_x64_[^_]+\.msi$/, targets: ['windows-x86_64-msi'] },
  {
    label: 'arm64 -setup.exe',
    pattern: /_arm64-setup\.exe$/,
    targets: ['windows-aarch64-nsis', 'windows-aarch64'],
  },
  {
    label: 'universal .app.tar.gz',
    pattern: /\.app\.tar\.gz$/,
    targets: ['darwin-aarch64-app', 'darwin-aarch64', 'darwin-x86_64-app', 'darwin-x86_64'],
  },
]

/** Whether the signature covers `version`; the app rejects one that does not. */
const isSignedFor = (signature, version) =>
  Buffer.from(signature, 'base64')
    .toString('utf8')
    .split('\n')
    .filter((line) => line.startsWith('trusted comment:'))
    .some((line) => line.split('\t').includes(`version:${version}`))

/**
 * The `latest.json` installed apps read to find an update.
 *
 * @param {{ tag: string, repository: string, signatures: Record<string, string> }} release
 *   `signatures` maps each `.sig` asset's name to its contents.
 */
export const buildUpdateManifest = ({ tag, repository, signatures }) => {
  const version = tag.replace(/^v/, '')
  const platforms = {}

  for (const { label, pattern, targets } of INSTALLERS) {
    const name = Object.keys(signatures).find(
      (file) => file.endsWith('.sig') && pattern.test(file.slice(0, -'.sig'.length)),
    )
    if (!name) throw new Error(`${tag} has no signed ${label}`)
    const signature = signatures[name].trim()
    if (!isSignedFor(signature, version)) {
      throw new Error(`${name} is not signed for version ${version}`)
    }
    const url = `https://github.com/${repository}/releases/download/${tag}/${name.slice(0, -'.sig'.length)}`
    for (const target of targets) platforms[target] = { url, signature }
  }

  return { version, platforms }
}
