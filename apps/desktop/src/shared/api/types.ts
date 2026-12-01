import type { ApiPaths, ApiSchemas } from '@bitrate/contracts'

type JsonOf<TResponse> = TResponse extends { content: { 'application/json': infer TBody } }
  ? TBody
  : never

/** The JSON body a GET endpoint answers with on success: `ApiData<'/api/v1/auth/me'>`. */
export type ApiData<TPath extends keyof ApiPaths> = ApiPaths[TPath] extends {
  get: { responses: infer TResponses }
}
  ? TResponses extends { 200: infer TOk }
    ? JsonOf<TOk>
    : never
  : never

/** A named schema from the OpenAPI contract: `ApiSchema<'TrackResponseDto'>`. */
export type ApiSchema<TName extends keyof ApiSchemas> = ApiSchemas[TName]
