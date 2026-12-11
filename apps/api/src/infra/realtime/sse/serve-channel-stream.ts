import { Logger } from '@nestjs/common'
import type { Request, Response } from 'express'
import type { RealtimeHub } from '../realtime-hub'
import type { ChannelStream } from './channel-stream.types'
import { openEventStream } from './open-event-stream'

/**
 * Comment frames keep idle streams open: nginx drops an upstream silent for 60 s and the
 * Cloudflare edge one silent for about 100 s.
 */
export const SSE_HEARTBEAT_MS = 25_000
/** How long a client waits before reconnecting after the stream drops. */
const RETRY_MS = 5_000

const logger = new Logger('ChannelStream')

/**
 * Serves one live stream until the client goes away. Subscribing comes first, so a failure
 * there is still an ordinary HTTP error; frames are written one at a time in arrival order
 * even when building one reads the database.
 */
export async function serveChannelStream(
  hub: RealtimeHub,
  req: Request,
  res: Response,
  stream: ChannelStream,
  heartbeatMs = SSE_HEARTBEAT_MS,
): Promise<void> {
  const pending: Array<() => Promise<string | undefined>> = []
  // Held until the snapshot is queued, so messages arriving while subscribing wait behind it.
  let draining = true
  let closed = false

  const write = (frame: string) => {
    if (!(closed || res.writableEnded)) res.write(frame)
  }
  const drain = async () => {
    draining = true
    for (let build = pending.shift(); build && !closed; build = pending.shift()) {
      try {
        const frame = await build()
        if (frame) write(frame)
      } catch (error: unknown) {
        logger.warn(`Building a frame for ${stream.channel} failed: ${String(error)}`)
      }
    }
    draining = false
  }
  const enqueue = (build: () => Promise<string | undefined>) => {
    if (stream.coalesce && pending.length > 0) return
    pending.push(build)
    if (!draining) void drain()
  }

  const unsubscribe = await hub.subscribe(stream.channel, (message) => {
    enqueue(() => stream.frame(message))
  })
  if (req.destroyed) {
    await unsubscribe()
    return
  }
  openEventStream(res)
  write(`retry: ${RETRY_MS}\n\n`)
  pending.unshift(stream.open)
  void drain()
  const heartbeat = setInterval(() => write(': keep-alive\n\n'), heartbeatMs)

  req.on('close', () => {
    closed = true
    clearInterval(heartbeat)
    pending.length = 0
    res.end()
    void unsubscribe()
  })
}
