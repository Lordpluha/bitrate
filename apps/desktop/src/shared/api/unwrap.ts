import { ApiError } from './ApiError'

/** The shape every `openapi-fetch` call resolves to. */
type FetchResult<TData> = {
  data?: TData
  error?: unknown
  response: Response
}

/**
 * The data of a successful call, or an {@link ApiError} for any other answer. Query functions
 * use it so React Query sees failures as failures instead of as `undefined` data.
 */
export const unwrap = <TData>({ data, error, response }: FetchResult<TData>): TData => {
  if (!response.ok) throw new ApiError(response.status, error)
  return data as TData
}
