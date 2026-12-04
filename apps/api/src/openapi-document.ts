import type { INestApplication } from '@nestjs/common'
import { type OpenAPIObject, SwaggerModule } from '@nestjs/swagger'
import { cleanupOpenApiDoc } from 'nestjs-zod'

/** Input for {@link createOpenApiDocument}. */
type CreateOpenApiDocumentInput = {
  /** The application whose controllers and DTOs are documented. */
  app: INestApplication
  /** The document's metadata, from `DocumentBuilder.build()`. */
  config: Omit<OpenAPIObject, 'paths'>
}

/**
 * The OpenAPI document the API serves at `/swagger/json` and the API contracts are generated from.
 *
 * nestjs-zod leaves its DTO schemas half-finished in `SwaggerModule.createDocument` (empty `type`,
 * zod's `type: [x, "null"]` shorthand kept aside) and completes them in `cleanupOpenApiDoc`.
 * Skipping that step documents a nullable field as an array. Tests build the document through
 * this same function so they check what clients actually receive.
 */
export function createOpenApiDocument({ app, config }: CreateOpenApiDocumentInput): OpenAPIObject {
  return cleanupOpenApiDoc(SwaggerModule.createDocument(app, config))
}
