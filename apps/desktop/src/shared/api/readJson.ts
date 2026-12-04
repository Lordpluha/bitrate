import type { z } from 'zod'
import { ApiError } from './ApiError'

/** The validated JSON body of a raw response; an empty body reads as `null`. */
export const readJson = async <TSchema extends z.ZodType>(
  response: Response,
  schema: TSchema,
): Promise<z.infer<TSchema>> => {
  const text = await response.text()
  const body: unknown = text ? JSON.parse(text) : null
  if (!response.ok) throw new ApiError(response.status, body)
  return schema.parse(body)
}
