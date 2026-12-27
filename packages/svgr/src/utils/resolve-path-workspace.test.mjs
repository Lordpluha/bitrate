import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { resolvePath } from './resolve-path.mjs'

let root

/** Writes a file under the temporary workspace root, creating parent directories. */
function write(relPath, content) {
  const file = path.join(root, relPath)
  fs.mkdirSync(path.dirname(file), { recursive: true })
  fs.writeFileSync(file, content)
}

/** Creates a package directory with a package.json carrying the given name. */
function pkg(relDir, name) {
  write(`${relDir}/package.json`, JSON.stringify({ name }))
  return path.join(root, relDir)
}

beforeEach(() => {
  root = fs.mkdtempSync(path.join(os.tmpdir(), 'svgr-resolve-'))
  vi.spyOn(console, 'error').mockImplementation(() => {})
})

afterEach(() => {
  vi.restoreAllMocks()
  fs.rmSync(root, { recursive: true, force: true })
})

describe('resolvePath workspace discovery', () => {
  it('reports a missing workspace root by name and logs the failure', async () => {
    const base = path.join(root, 'nested')
    fs.mkdirSync(base)
    await expect(resolvePath('@x/foo', base)).rejects.toThrow('Workspace root not found')
    expect(console.error).toHaveBeenCalledWith(
      'Failed to resolve package path: @x/foo',
      'Workspace root not found',
    )
  })

  it('finds a root declared by package.json workspaces and searches packages/* by default', async () => {
    write('package.json', JSON.stringify({ workspaces: ['packages/*'] }))
    const dir = pkg('packages/foo', '@x/foo')
    fs.mkdirSync(path.join(root, 'apps'))
    expect(await resolvePath('@x/foo/icons', path.join(root, 'apps'))).toBe(path.join(dir, 'icons'))
  })

  it('reads package patterns from pnpm-workspace.yaml', async () => {
    write('pnpm-workspace.yaml', "packages:\n  - 'apps/*'\n")
    const dir = pkg('apps/foo', '@x/foo')
    expect(await resolvePath('@x/foo', root)).toBe(dir)
  })

  it('accepts trailing spaces after the packages key', async () => {
    write('pnpm-workspace.yaml', 'packages: \n  - apps/*\n')
    const dir = pkg('apps/foo', '@x/foo')
    expect(await resolvePath('@x/foo', root)).toBe(dir)
  })

  it('reads the last pattern when the file has no trailing newline', async () => {
    write('pnpm-workspace.yaml', 'packages:\n  - libs/*\n  - apps/*')
    const dir = pkg('apps/foo', '@x/foo')
    expect(await resolvePath('@x/foo', root)).toBe(dir)
  })

  it('strips every space after the list dash', async () => {
    write('pnpm-workspace.yaml', 'packages:\n  -   "apps/*"\n')
    const dir = pkg('apps/foo', '@x/foo')
    expect(await resolvePath('@x/foo', root)).toBe(dir)
  })

  it('falls back to packages/* when the yaml has no packages list', async () => {
    write('pnpm-workspace.yaml', 'onlyBuiltDependencies:\n  - esbuild\n')
    const dir = pkg('packages/foo', '@x/foo')
    expect(await resolvePath('@x/foo', root)).toBe(dir)
  })

  it('skips directories without package.json and reports the missing package', async () => {
    write('pnpm-workspace.yaml', 'packages:\n  - packages/*\n')
    fs.mkdirSync(path.join(root, 'packages/empty'), { recursive: true })
    pkg('packages/other', '@x/other')
    await expect(resolvePath('@x/foo', root)).rejects.toThrow(
      'Package @x/foo not found in workspace',
    )
  })
})
