import { API_DOC_DESCRIPTION } from '@common/swagger'
import { describe, expect, it } from '@jest/globals'
import { buildSwaggerConfig } from './swagger-config'

const servers = { local: 'http://localhost:3000', deployed: 'https://api.example' }

const schemesOf = (surface: Parameters<typeof buildSwaggerConfig>[0]) =>
  Object.keys(buildSwaggerConfig(surface, servers).components?.securitySchemes ?? {}).sort()

describe('buildSwaggerConfig (#458)', () => {
  it('documents the listener and artist sessions and Google sign-in on the public API', () => {
    expect(schemesOf('public')).toEqual([
      'artist_access_token',
      'artist_refresh_token',
      'oauth2',
      'user_access_token',
      'user_refresh_token',
    ])
  })

  it('documents only the staff session on the operator API', () => {
    expect(schemesOf('admin')).toEqual(['staff_access_token', 'staff_refresh_token'])
  })

  it('names the operator document apart from the public one', () => {
    const publicTitle = buildSwaggerConfig('public', servers).info.title
    const adminTitle = buildSwaggerConfig('admin', servers).info.title

    expect(adminTitle).not.toEqual(publicTitle)
  })

  it('lists the given local and deployed servers', () => {
    expect(buildSwaggerConfig('admin', servers).servers?.map(({ url }) => url)).toEqual([
      'http://localhost:3000',
      'https://api.example',
    ])
  })

  it('describes the public document with the API description and the operator one apart', () => {
    const publicDescription = buildSwaggerConfig('public', servers).info.description
    const adminDescription = buildSwaggerConfig('admin', servers).info.description

    expect(publicDescription).toBe(API_DOC_DESCRIPTION)
    expect(adminDescription).toEqual(expect.any(String))
    expect(adminDescription).not.toEqual(publicDescription)
  })

  it('documents Google sign-in as an authorization-code flow on the public API', () => {
    const oauth2 = buildSwaggerConfig('public', servers).components?.securitySchemes?.oauth2

    expect(oauth2).toEqual({
      type: 'oauth2',
      flows: {
        authorizationCode: {
          authorizationUrl: '/api/v1/auth/oauth/google',
          tokenUrl: '/api/v1/auth/oauth/google/callback',
          scopes: {},
        },
      },
    })
  })

  it('describes each session cookie scheme by its token kind and audience', () => {
    const schemes = buildSwaggerConfig('admin', servers).components?.securitySchemes

    expect(schemes?.staff_refresh_token).toEqual({
      type: 'apiKey',
      in: 'cookie',
      name: 'staff_refresh_token',
      description: expect.stringMatching(/refresh.*staff/),
    })
  })
})
