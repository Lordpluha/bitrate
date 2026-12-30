import { createServer, type RequestListener, type Server } from 'node:http'
import { Injectable, type OnApplicationShutdown } from '@nestjs/common'

/** The second HTTP listener of the process, for the operator API (ADR-0092). */
@Injectable()
export class InternalServer implements OnApplicationShutdown {
  private server?: Server

  async listen(handler: RequestListener, port: number) {
    const server = createServer(handler)
    this.server = server
    await new Promise<void>((resolve, reject) => {
      server.once('error', reject)
      server.listen(port, resolve)
    })
  }

  async onApplicationShutdown() {
    const { server } = this
    if (!server) return
    await new Promise<void>((resolve) => server.close(() => resolve()))
  }
}
