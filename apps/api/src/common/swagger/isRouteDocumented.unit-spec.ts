import { mkdirSync, rmSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { afterAll, beforeAll, describe, expect, it, jest } from '@jest/globals'
import { Get, Post } from '@nestjs/common'
import { ApiOperation } from '@nestjs/swagger'
import { findRoutes, SRC_DIR } from './controller-routes'
import { createRouteDocumentedChecker } from './isRouteDocumented'

/** Points alias resolution at a throwaway source tree instead of the real API. */
jest.mock('./controller-routes', () => {
  const actual = jest.requireActual<typeof import('./controller-routes')>('./controller-routes')
  const fs = jest.requireActual<typeof import('node:fs')>('node:fs')
  const os = jest.requireActual<typeof import('node:os')>('node:os')
  const nodePath = jest.requireActual<typeof import('node:path')>('node:path')
  return { ...actual, SRC_DIR: fs.mkdtempSync(nodePath.join(os.tmpdir(), 'route-documented-')) }
})

const CALLS_OPERATION = 'return ApiOperation({})'

/** Fixture source tree, relative to the mocked `SRC_DIR`. */
const FIXTURE_FILES: Record<string, string> = {
  'side-effect.ts': '',
  'modules/feature/decorators/factory.ts': `export function ApiFromModules() { ${CALLS_OPERATION} }`,
  'infra/storage/swagger.ts': `export function ApiFromInfra() { ${CALLS_OPERATION} }`,
  'common/docs/factory.ts': `export function ApiFromCommon() { ${CALLS_OPERATION} }
export function ApiFromUnknownAlias() { ${CALLS_OPERATION} }`,
  'local/factories.ts': `export function ApiLocal() { ${CALLS_OPERATION} }
export function ApiSibling() { ${CALLS_OPERATION} }
export async function ApiAsync() { ${CALLS_OPERATION} }
export const unused = 1, ApiMulti = () => ApiOperation({})`,
  'specs/factory.spec.ts': `export function ApiSpecOnly() { ${CALLS_OPERATION} }`,
  'private/factories.ts': `function ApiPrivate() { ${CALLS_OPERATION} }
async function ApiPrivateAsync() { ${CALLS_OPERATION} }`,
  'ordered/factories.ts': `export default function () { return 1 }
export function helper() { return 2 }
export function ApiOrdered() { ${CALLS_OPERATION} }`,
  'controllers/sample.controller.ts': `import '../side-effect'
import { Get, Post } from '@nestjs/common'
import { ApiOperation } from '@nestjs/swagger'
import { ApiFromModules } from '@modules/feature/decorators'
import { ApiFromInfra } from '@infra/storage/swagger'
import { ApiFromCommon } from '@common/docs'
import { ApiFromUnknownAlias } from '@shared/docs'
import { ApiLocal, ApiAsync, ApiMulti } from '../local/factories'
import { ApiSibling } from '../local/missing'
import { ApiSpecOnly } from '../specs'
import { ApiPrivate, ApiPrivateAsync } from '../private'
import { ApiOrdered } from '../ordered'

export class SampleController {
  @Get() @ApiOperation({}) direct() {}
  @Get() @Post() @ApiOperation({}) twoVerbs() {}
  @Get() verbOnly() {}
  @Get() @ApiFromModules() viaModules() {}
  @Get() @ApiFromInfra() viaInfra() {}
  @Get() @ApiFromCommon() viaCommon() {}
  @Get() @ApiFromUnknownAlias() viaUnknownAlias() {}
  @Get() @ApiLocal() viaLocal() {}
  @Get() @ApiAsync() viaAsync() {}
  @Get() @ApiMulti() viaMulti() {}
  @Get() @ApiSibling() viaMissingFile() {}
  @Get() @ApiSpecOnly() viaSpecFile() {}
  @Get() @ApiPrivate() viaPrivate() {}
  @Get() @ApiPrivateAsync() viaPrivateAsync() {}
  @Get() @ApiOrdered() viaOrdered() {}
}
`,
}

const isDocumented = createRouteDocumentedChecker([
  { mode: 'one', decorators: { Get, Post } },
  { mode: 'one', decorators: { ApiOperation } },
])

describe('createRouteDocumentedChecker', () => {
  let verdicts: Record<string, boolean>

  beforeAll(() => {
    for (const [relative, text] of Object.entries(FIXTURE_FILES)) {
      const file = path.join(SRC_DIR, relative)
      mkdirSync(path.dirname(file), { recursive: true })
      writeFileSync(file, text)
    }
    const controller = path.join(SRC_DIR, 'controllers/sample.controller.ts')
    verdicts = Object.fromEntries(
      findRoutes(controller, { Get, Post }).map((route) => [route.method, isDocumented(route)]),
    )
  })

  afterAll(() => {
    rmSync(SRC_DIR, { recursive: true, force: true })
  })

  it('accepts one verb with one direct operation decorator', () => {
    expect(verdicts.direct).toBe(true)
  })

  it('rejects a route matching a selector more than once', () => {
    expect(verdicts.twoVerbs).toBe(false)
  })

  it('rejects a route that fails any one selector', () => {
    expect(verdicts.verbOnly).toBe(false)
  })

  it.each([
    ['@modules/ alias', 'viaModules'],
    ['@infra/ alias to a file', 'viaInfra'],
    ['@common/ alias', 'viaCommon'],
    ['relative import of a file', 'viaLocal'],
  ])('follows a factory imported through a %s', (_case, method) => {
    expect(verdicts[method]).toBe(true)
  })

  it.each([
    ['an exported async function', 'viaAsync'],
    ['one declarator of a multi-declarator export', 'viaMulti'],
    ['an exported function declared after other functions', 'viaOrdered'],
  ])('finds a factory declared as %s', (_case, method) => {
    expect(verdicts[method]).toBe(true)
  })

  it('ignores imports from an unknown alias', () => {
    expect(verdicts.viaUnknownAlias).toBe(false)
  })

  it('does not guess a factory for a relative import that resolves to nothing', () => {
    expect(verdicts.viaMissingFile).toBe(false)
  })

  it('does not look inside spec files', () => {
    expect(verdicts.viaSpecFile).toBe(false)
  })

  it.each([
    ['a plain', 'viaPrivate'],
    ['an async', 'viaPrivateAsync'],
  ])('does not count %s non-exported function', (_case, method) => {
    expect(verdicts[method]).toBe(false)
  })
})
