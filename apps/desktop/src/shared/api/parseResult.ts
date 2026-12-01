import type { z } from 'zod'
import { unwrap } from './unwrap'

type FetchResult = {
  data?: unknown
  error?: unknown
  response: Response
}

/**
 * The validated body of a successful call. The OpenAPI contract under-documents several
 * answers (an album's tracks, embedded artists), so the desktop validates the fields it reads
 * with its own schema instead of trusting the generated type.
 */
export const parseResult = <TSchema extends z.ZodType>(
  result: FetchResult,
  schema: TSchema,
): z.infer<TSchema> => schema.parse(unwrap(result))
