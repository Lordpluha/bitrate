import { describe, expect, it } from '@jest/globals'
import { EXCLUSION_KIND_PARAM, ID_PARAM, NOT_INTERESTED_KIND_PARAM, PAGE_QUERIES } from './params'

/** `@nestjs/swagger`'s `DECORATORS.API_PARAMETERS` key; `dist/constants` is not exported. */
const API_PARAMETERS_METADATA_KEY = 'swagger/apiParameters'

type SwaggerParameter = Record<string, unknown>

/** The OpenAPI parameters the given decorators document on a route handler. */
const documented = (...decorators: MethodDecorator[]): SwaggerParameter[] => {
  class Host {
    handler(): undefined {
      return undefined
    }
  }
  const descriptor = Object.getOwnPropertyDescriptor(Host.prototype, 'handler')
  if (!descriptor) throw new Error('handler descriptor missing')
  for (const decorator of decorators) decorator(Host.prototype, 'handler', descriptor)
  return Reflect.getMetadata(API_PARAMETERS_METADATA_KEY, descriptor.value) as SwaggerParameter[]
}

describe('taste route parameters', () => {
  it('documents the id path parameter as a uuid', () => {
    expect(documented(ID_PARAM)).toEqual([
      expect.objectContaining({ in: 'path', name: 'id', type: 'string', format: 'uuid' }),
    ])
  })

  it('documents page and limit as optional numeric queries', () => {
    expect(documented(...PAGE_QUERIES)).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ in: 'query', name: 'page', required: false, example: 1 }),
        expect.objectContaining({ in: 'query', name: 'limit', required: false, example: 20 }),
      ]),
    )
    expect(PAGE_QUERIES).toHaveLength(2)
  })

  it('documents the hidden-item kinds as path segments', () => {
    expect(JSON.stringify(documented(NOT_INTERESTED_KIND_PARAM))).toContain('"tracks","artists"')
    expect(documented(NOT_INTERESTED_KIND_PARAM)).toEqual([
      expect.objectContaining({ in: 'path', name: 'kind' }),
    ])
  })

  it('documents the exclusion kinds as path segments', () => {
    expect(JSON.stringify(documented(EXCLUSION_KIND_PARAM))).toContain(
      '"playlists","albums","tracks"',
    )
    expect(documented(EXCLUSION_KIND_PARAM)).toEqual([
      expect.objectContaining({ in: 'path', name: 'kind' }),
    ])
  })
})
