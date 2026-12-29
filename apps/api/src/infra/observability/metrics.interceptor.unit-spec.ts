import { describe, expect, it } from '@jest/globals'
import type { ExecutionContext } from '@nestjs/common'
import type { Request } from 'express'
import { resolveMetricRoute } from './metrics.interceptor'

class CatalogController {
  getItem() {
    return undefined
  }
}

const context = {
  getClass: () => CatalogController,
  getHandler: () => CatalogController.prototype.getItem,
} as unknown as ExecutionContext

describe('resolveMetricRoute', () => {
  it('uses the registered route template instead of a concrete request path', () => {
    const request = {
      path: '/api/v1/catalog/user-controlled-id',
      route: { path: '/api/v1/catalog/:id' },
    } as Request

    expect(resolveMetricRoute(context, request)).toBe('/api/v1/catalog/:id')
  })

  it('uses bounded controller metadata when no route template exists', () => {
    const request = { path: `/missing/${'x'.repeat(1_000)}` } as Request

    expect(resolveMetricRoute(context, request)).toBe('CatalogController.getItem')
  })
})

describe('resolveMetricRoute fallbacks', () => {
  const withRoute = (path: string) => ({ route: { path } }) as Request

  it('ignores an empty route template', () => {
    expect(resolveMetricRoute(context, withRoute(''))).toBe('CatalogController.getItem')
  })

  it('keeps a route template of exactly 256 characters', () => {
    const path = `/${'a'.repeat(255)}`

    expect(resolveMetricRoute(context, withRoute(path))).toBe(path)
  })

  it('ignores a route template longer than 256 characters', () => {
    expect(resolveMetricRoute(context, withRoute(`/${'a'.repeat(256)}`))).toBe(
      'CatalogController.getItem',
    )
  })

  it('reports an unknown route when Nest exposes no controller class', () => {
    const noClass = {
      getClass: () => undefined,
      getHandler: () => CatalogController.prototype.getItem,
    } as unknown as ExecutionContext

    expect(resolveMetricRoute(noClass, {} as Request)).toBe('unknown')
  })

  it('reports an unknown route when Nest exposes no handler', () => {
    const noHandler = {
      getClass: () => CatalogController,
      getHandler: () => undefined,
    } as unknown as ExecutionContext

    expect(resolveMetricRoute(noHandler, {} as Request)).toBe('unknown')
  })

  it('reports an unknown route when the handler has no name', () => {
    const anonymousHandler = {
      getClass: () => CatalogController,
      getHandler: () => ({ name: '' }),
    } as unknown as ExecutionContext

    expect(resolveMetricRoute(anonymousHandler, {} as Request)).toBe('unknown')
  })
})
