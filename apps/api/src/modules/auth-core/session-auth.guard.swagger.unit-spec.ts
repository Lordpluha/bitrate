import { describe, expect, it } from '@jest/globals'
import { type CanActivate, HttpStatus } from '@nestjs/common'
import { sessionAuth } from './session-auth.guard'
import { UNAUTHORIZED_ERRORS } from './unauthorized.errors'

/**
 * `@nestjs/swagger`'s `DECORATORS.API_RESPONSE` metadata key, copied rather than imported: the
 * package's `exports` map does not publish `dist/constants` (see admin-list-query-coverage).
 */
const API_RESPONSE_METADATA_KEY = 'swagger/apiResponse'

class AllowGuard implements CanActivate {
  canActivate() {
    return true
  }
}

class Routes {
  @sessionAuth(AllowGuard, 'access', 'user')
  me() {
    return 'me'
  }
}

interface DocumentedResponse {
  schema: { type: string; properties: Record<string, Record<string, unknown>> }
}

const documented401 = (): DocumentedResponse => {
  const responses: Record<number, DocumentedResponse> = Reflect.getMetadata(
    API_RESPONSE_METADATA_KEY,
    Routes.prototype.me,
  )
  const response = responses[HttpStatus.UNAUTHORIZED]
  if (!response) throw new Error('The route documents no 401 response')
  return response
}

describe('sessionAuth Swagger contract', () => {
  const messageKeys = Object.values(UNAUTHORIZED_ERRORS)

  it('documents the 401 body as an object of status, message, error and code', () => {
    const { schema } = documented401()

    expect(schema.type).toBe('object')
    expect(Object.keys(schema.properties).sort()).toEqual(
      ['code', 'error', 'message', 'statusCode'].sort(),
    )
  })

  it('documents the numeric 401 status code', () => {
    expect(documented401().schema.properties.statusCode).toEqual({
      type: 'number',
      example: HttpStatus.UNAUTHORIZED,
    })
  })

  it.each(['message', 'code'])('documents %s as one of the unauthorized message keys', (field) => {
    expect(documented401().schema.properties[field]).toMatchObject({
      type: 'string',
      enum: messageKeys,
      example: UNAUTHORIZED_ERRORS.INVALID_OR_EXPIRED_TOKEN,
    })
  })

  it('documents the error name as a string', () => {
    expect(documented401().schema.properties.error).toMatchObject({ type: 'string' })
  })
})
