import { describe, expect, it } from '@jest/globals'
import type { Response } from 'express'
import { openEventStream } from './open-event-stream'

/** Records the response head as a client would receive it once headers are flushed. */
class HeadRecorder {
  statusCode = 0
  readonly headers = new Map<string, string>()
  flushed: { statusCode: number; headers: Record<string, string> } | undefined

  status(code: number) {
    this.statusCode = code
    return this
  }

  setHeader(name: string, value: string) {
    this.headers.set(name, value)
    return this
  }

  flushHeaders() {
    this.flushed = { statusCode: this.statusCode, headers: Object.fromEntries(this.headers) }
  }
}

describe('openEventStream', () => {
  it('sends an unbuffered 200 event-stream head before any event is written', () => {
    const res = new HeadRecorder()

    openEventStream(res as unknown as Response)

    expect(res.flushed).toEqual({
      statusCode: 200,
      headers: {
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-cache, no-transform',
        Connection: 'keep-alive',
        'X-Accel-Buffering': 'no',
      },
    })
  })
})
