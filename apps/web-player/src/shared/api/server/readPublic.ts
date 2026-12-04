import type { z } from 'zod'

type ReadPublicInput<Schema extends z.ZodType> = {
  data: unknown
  response: Response
  schema: Schema
}

/**
 * The parsed body of a public read, or null when there is no such record: the API answers 4xx
 * or, for some lookups, 200 with an empty body. A server failure or a rate limit throws, so a
 * crawler sees a temporary 500 and never a false 404.
 */
export const readPublic = <Schema extends z.ZodType>({
  data,
  response,
  schema,
}: ReadPublicInput<Schema>): z.infer<Schema> | null => {
  if (response.status >= 500 || response.status === 429) {
    throw new Error(`Public API read failed with status ${response.status}`)
  }
  if (!response.ok || !data) return null
  return schema.parse(data)
}
