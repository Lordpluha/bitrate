import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { afterAll, beforeAll, describe, expect, it } from '@jest/globals'
import { Get, Post } from '@nestjs/common'
import { findRoutes } from './controller-routes'

const CONTROLLER_SOURCE = `
import { Controller, Get, Post } from '@nestjs/common'
import * as Http from '@nestjs/common'

const registry = { tag: () => () => undefined }

@Get()
@Controller('sample')
export class SampleController {
  @Get()
  plain() {}

  @Http.Post()
  viaNamespace() {}

  @Get()
  @(registry.tag)()
  withElementAccessDecorator() {}

  @Get()
  handler = () => 1

  helper() {}
}
`

describe('findRoutes', () => {
  let dir: string
  let file: string

  beforeAll(() => {
    dir = mkdtempSync(path.join(tmpdir(), 'controller-routes-'))
    file = path.join(dir, 'sample.controller.ts')
    writeFileSync(file, CONTROLLER_SOURCE)
  })

  afterAll(() => {
    rmSync(dir, { recursive: true, force: true })
  })

  const routesByMethod = () =>
    Object.fromEntries(findRoutes(file, { Get, Post }).map((route) => [route.method, route]))

  it('reports only decorated methods, not decorated classes or properties', () => {
    expect(Object.keys(routesByMethod())).toEqual([
      'plain',
      'viaNamespace',
      'withElementAccessDecorator',
    ])
  })

  it('records the file and the decorator names of each route', () => {
    expect(routesByMethod().plain).toEqual({ file, method: 'plain', decoratorNames: ['Get'] })
  })

  it('names a decorator referenced through a namespace by its property', () => {
    expect(routesByMethod().viaNamespace?.decoratorNames).toEqual(['Post'])
  })

  it('drops decorators whose callee has no plain name', () => {
    expect(routesByMethod().withElementAccessDecorator?.decoratorNames).toEqual(['Get'])
  })
})
