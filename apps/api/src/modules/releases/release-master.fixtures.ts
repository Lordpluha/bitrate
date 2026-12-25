import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

/** A private scratch directory standing in for the upload temp dir. */
export function createUploadDir(): { dir: string; cleanup: () => void } {
  const dir = mkdtempSync(join(tmpdir(), 'release-master-spec-'))
  return { dir, cleanup: () => rmSync(dir, { recursive: true, force: true }) }
}

/** Writes `body` as a Multer disk upload inside `dir` and returns its file object. */
export function diskUpload(
  dir: string,
  overrides: Partial<Express.Multer.File> = {},
  body = 'abc',
): Express.Multer.File {
  const filename = overrides.filename ?? 'upload.wav'
  writeFileSync(join(dir, filename), body)
  return {
    fieldname: 'audio',
    originalname: 'track.wav',
    encoding: '7bit',
    mimetype: 'audio/wav',
    size: Buffer.byteLength(body),
    destination: dir,
    filename,
    path: join(dir, filename),
    ...overrides,
  } as Express.Multer.File
}
