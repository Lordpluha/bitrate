import { ApiError } from './ApiError'

/**
 * `GET /tracks/{id}`, `/albums/{id}` and `/artists/{id}` answer a missing item with `200 null`
 * rather than 404. Screens branch on one not-found signal, so `null` becomes the same
 * {@link ApiError} a 404 would.
 */
export const orNotFound = <TValue>(value: TValue | null | undefined): TValue => {
  if (value === null || value === undefined) throw new ApiError(404, null)
  return value
}
