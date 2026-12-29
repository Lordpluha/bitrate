import { afterAll, beforeAll, describe, expect, it } from '@jest/globals'
import { Controller, Get, type INestApplication } from '@nestjs/common'
import { type OpenAPIObject, SwaggerModule } from '@nestjs/swagger'
import { Test } from '@nestjs/testing'
import { buildSwaggerConfig } from './swagger-config'

@Controller('ping')
class PingController {
  @Get()
  ping(): string {
    return 'pong'
  }
}

const servers = { local: 'http://localhost:3000', deployed: 'https://api.example' }

/** Server-wide statuses every operation must document (#458). */
const GLOBAL_STATUSES = [
  '405',
  '408',
  '429',
  '500',
  '501',
  '502',
  '503',
  '504',
  '505',
  '507',
  '508',
]

describe('buildSwaggerConfig global responses', () => {
  let app: INestApplication
  const documents: Partial<Record<'public' | 'admin', OpenAPIObject>> = {}

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ controllers: [PingController] }).compile()
    app = moduleRef.createNestApplication()
    await app.init()
    for (const surface of ['public', 'admin'] as const) {
      documents[surface] = SwaggerModule.createDocument(app, buildSwaggerConfig(surface, servers))
    }
  })

  afterAll(async () => {
    await app.close()
  })

  it.each(['public', 'admin'] as const)(
    'lists every server-wide error on each %s operation',
    (surface) => {
      const responses = documents[surface]?.paths['/ping']?.get?.responses ?? {}

      for (const status of GLOBAL_STATUSES) {
        expect(responses[status]).toMatchObject({ description: expect.stringMatching(/\S/) })
      }
      expect(responses.default).toBeUndefined()
    },
  )
})
