import { EventEmitter } from 'node:events'
import type { SupportEvent } from '@bitrate/support-core'
import { ConflictException, Logger } from '@nestjs/common'
import type { Request, Response } from 'express'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { LeaseService } from '../lease/lease.service.js'
import { conversation } from './__tests__/support-turn.fakes.js'
import { SupportChatService } from './support-chat.service.js'
import type { SupportConversationRow } from './support-conversation-row.js'
import type { SupportConversationsService } from './support-conversations.service.js'
import type { SupportTurnService } from './support-turn.service.js'

/** What the client receives on the wire. */
class FakeResponse {
  statusCode = 0
  readonly headers = new Map<string, string>()
  readonly chunks: string[] = []
  writableEnded = false
  headersSent = false

  status(code: number) {
    this.statusCode = code
    return this
  }

  setHeader(name: string, value: string) {
    this.headers.set(name, value)
    return this
  }

  flushHeaders() {
    this.headersSent = true
  }

  write(chunk: string) {
    this.chunks.push(chunk)
    return true
  }

  end() {
    this.writableEnded = true
  }
}

type Turn = (req: EventEmitter, res: FakeResponse, signal: AbortSignal) => Iterable<SupportEvent>

const DONE: SupportEvent = {
  type: 'done',
  outcome: 'answered',
  grounded: true,
  usage: { inputTokens: 1, outputTokens: 1 },
}

function setup(turn: Turn, lockFree = true) {
  const req = new EventEmitter()
  const res = new FakeResponse()
  const signals: AbortSignal[] = []
  const release = vi.fn(async () => undefined)
  const leases = { acquire: vi.fn(async () => (lockFree ? release : undefined)) }
  const conversations = { forTurn: vi.fn(() => Promise.resolve(conversation())) }
  const turns = {
    run: vi.fn((_row: SupportConversationRow, _text: string, signal: AbortSignal) => {
      signals.push(signal)
      return turn(req, res, signal)
    }),
  }
  const service = new SupportChatService(
    conversations as unknown as SupportConversationsService,
    turns as unknown as SupportTurnService,
    leases as unknown as LeaseService,
  )
  const stream = () =>
    service.stream(
      'c1',
      { userId: 'u1' },
      'Hi',
      req as unknown as Request,
      res as unknown as Response,
    )
  return { req, res, release, turns, signals, stream }
}

describe('SupportChatService.stream', () => {
  beforeEach(() => {
    vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined)
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('streams every event as an SSE frame, then ends and frees the conversation', async () => {
    const { req, res, release, stream } = setup(function* () {
      yield { type: 'text-delta', text: 'Hello' }
      yield DONE
    })

    await stream()

    expect(res.statusCode).toBe(200)
    expect(res.headers.get('Content-Type')).toBe('text/event-stream; charset=utf-8')
    expect(res.headersSent).toBe(true)
    expect(res.chunks).toEqual([
      'event: text-delta\ndata: {"text":"Hello"}\n\n',
      'event: done\ndata: {"outcome":"answered","grounded":true}\n\n',
    ])
    expect(res.writableEnded).toBe(true)
    expect(release).toHaveBeenCalledTimes(1)
    expect(req.listenerCount('close')).toBe(0)
  })

  it('refuses a second turn while one is running, before opening a stream', async () => {
    const { res, turns, stream } = setup(function* () {
      yield DONE
    }, false)

    await expect(stream()).rejects.toBeInstanceOf(ConflictException)
    expect(turns.run).not.toHaveBeenCalled()
    expect(res.statusCode).toBe(0)
    expect(res.writableEnded).toBe(false)
  })

  it('cancels the model call when the client disconnects mid-answer', async () => {
    const { signals, stream } = setup(function* (req) {
      yield { type: 'text-delta', text: 'Hel' }
      req.emit('close')
      yield DONE
    })

    await stream()

    expect(signals[0]?.aborted).toBe(true)
  })

  it('does not cancel anything when the connection closes after the answer ended', async () => {
    const { signals, stream } = setup(function* (req, res) {
      yield DONE
      res.end()
      req.emit('close')
    })

    await stream()

    expect(signals[0]?.aborted).toBe(false)
  })

  it('ends a failed turn with an error frame and still frees the conversation', async () => {
    const { req, res, release, stream } = setup(function* () {
      yield { type: 'text-delta', text: 'Hel' }
      throw new Error('model down')
    })

    await stream()

    expect(res.chunks).toEqual([
      'event: text-delta\ndata: {"text":"Hel"}\n\n',
      'event: error\ndata: {"code":"stream_failed"}\n\n',
    ])
    expect(res.writableEnded).toBe(true)
    expect(release).toHaveBeenCalledTimes(1)
    expect(req.listenerCount('close')).toBe(0)
  })

  it('writes no error frame into a response that has already ended', async () => {
    const { res, stream } = setup(function* (_req, response) {
      yield DONE
      response.end()
      throw new Error('late failure')
    })

    await stream()

    expect(res.chunks).toEqual(['event: done\ndata: {"outcome":"answered","grounded":true}\n\n'])
  })
})
