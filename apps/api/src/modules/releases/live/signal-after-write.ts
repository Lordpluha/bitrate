import type { CallHandler } from '@nestjs/common'
import type { Observable } from 'rxjs'
import { concatMap } from 'rxjs/operators'

const WRITE_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE'])

/**
 * Runs `signal` after a state-changing route succeeded and keeps the route's result. Reads
 * and failed writes signal nothing.
 */
export function signalAfterWrite(
  method: string,
  next: CallHandler,
  signal: () => Promise<void>,
): Observable<unknown> {
  if (!WRITE_METHODS.has(method)) return next.handle()
  return next.handle().pipe(
    concatMap(async (value: unknown) => {
      await signal()
      return value
    }),
  )
}
