/** A non-2xx answer from the API, with the status the screens branch on. */
export class ApiError extends Error {
  readonly status: number
  readonly body: unknown

  constructor(status: number, body: unknown) {
    super(readMessage(body) ?? `Request failed with status ${status}`)
    this.name = 'ApiError'
    this.status = status
    this.body = body
  }

  /** The API answered, but the thing asked for does not exist. */
  get isNotFound() {
    return this.status === 404
  }

  /** The session is missing or expired. */
  get isUnauthorized() {
    return this.status === 401
  }
}

/** NestJS error bodies carry `message` as a string or a list of validation messages. */
const readMessage = (body: unknown): string | undefined => {
  if (typeof body !== 'object' || body === null || !('message' in body)) return undefined
  const { message } = body
  if (typeof message === 'string') return message
  if (Array.isArray(message) && typeof message[0] === 'string') return message[0]
  return undefined
}
