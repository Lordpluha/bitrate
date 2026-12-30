import type { NextFunction, Request, Response } from 'express'

const INTERNAL_PATH = /^\/internal(\/|$)/i

/**
 * Splits the two ports of the process: `/internal/*` exists only on the internal one, and that
 * port serves nothing else. By the socket's own port, which a client cannot forge.
 */
export function internalRoutes(internalPort: number) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (INTERNAL_PATH.test(req.path) === (req.socket.localPort === internalPort)) next()
    else res.status(404).json({ statusCode: 404, message: 'Not Found' })
  }
}
