/**
 * Each installer's file ending and the updater targets it serves. `{os}-{arch}-{installer}` is
 * looked up first; the bare `{os}-{arch}` covers a build that does not know how it was installed.
 */
const INSTALLERS = [
  { ending: '.AppImage', targets: ['linux-x86_64-appimage', 'linux-x86_64'] },
  { ending: '.deb', targets: ['linux-x86_64-deb'] },
  { ending: '.rpm', targets: ['linux-x86_64-rpm'] },
  { ending: '-setup.exe', targets: ['windows-x86_64-nsis', 'windows-x86_64'] },
  { ending: '.msi', targets: ['windows-x86_64-msi'] },
  { ending: '.app.tar.gz', targets: ['darwin-aarch64-app', 'darwin-aarch64'] },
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

  for (const { ending, targets } of INSTALLERS) {
    const name = Object.keys(signatures).find((file) => file.endsWith(`${ending}.sig`))
    if (!name) throw new Error(`${tag} has no signed *${ending}`)
    const signature = signatures[name].trim()
    if (!isSignedFor(signature, version)) {
      throw new Error(`${name} is not signed for version ${version}`)
    }
    const url = `https://github.com/${repository}/releases/download/${tag}/${name.slice(0, -'.sig'.length)}`
    for (const target of targets) platforms[target] = { url, signature }
  }

  return { version, platforms }
}
