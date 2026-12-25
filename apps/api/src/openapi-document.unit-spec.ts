import { afterAll, beforeAll, describe, expect, it } from '@jest/globals'
import { Body, Controller, type INestApplication, Post } from '@nestjs/common'
import { DocumentBuilder, type OpenAPIObject } from '@nestjs/swagger'
import { Test } from '@nestjs/testing'
import { createZodDto } from 'nestjs-zod'
import { z } from 'zod'
import { createOpenApiDocument } from './openapi-document'

class NoteDto extends createZodDto(z.object({ title: z.string(), note: z.string().nullable() })) {}

@Controller('notes')
class NotesController {
  @Post()
  create(@Body() body: NoteDto): NoteDto {
    return body
  }
}

describe('createOpenApiDocument', () => {
  let app: INestApplication
  let document: OpenAPIObject

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ controllers: [NotesController] }).compile()
    app = moduleRef.createNestApplication()
    await app.init()
    document = createOpenApiDocument({
      app,
      config: new DocumentBuilder().setTitle('Notes API').build(),
    })
  })

  afterAll(async () => {
    await app.close()
  })

  it('keeps the given metadata and documents the application routes', () => {
    expect(document.info.title).toBe('Notes API')
    expect(document.paths['/notes']?.post).toBeDefined()
  })

  it('documents a nullable zod field as a nullable string, not an array', () => {
    const schema = document.components?.schemas?.NoteDto
    expect(schema).toMatchObject({ properties: { note: { type: 'string', nullable: true } } })
    expect(schema).not.toMatchObject({ properties: { note: { type: 'array' } } })
  })
})
