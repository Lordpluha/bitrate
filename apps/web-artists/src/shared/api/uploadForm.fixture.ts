import { vi } from 'vitest'

type ProgressHandler = (
  event: Pick<ProgressEvent, 'lengthComputable' | 'loaded' | 'total'>,
) => void

/** A scriptable stand-in for the browser request object the upload client drives. */
export class FakeUploadRequest {
  static instances: FakeUploadRequest[] = []

  method = ''
  url = ''
  withCredentials = false
  responseType = ''
  status = 0
  response: unknown = null
  body: unknown = undefined
  sent = false
  upload: { onprogress: ProgressHandler | null } = { onprogress: null }
  onload: (() => void) | null = null
  onerror: (() => void) | null = null
  onabort: (() => void) | null = null
  abort = vi.fn(() => this.onabort?.())

  constructor() {
    FakeUploadRequest.instances.push(this)
  }

  open(method: string, url: string) {
    this.method = method
    this.url = url
  }

  send(body: unknown) {
    this.body = body
    this.sent = true
  }

  respond(status: number, data: unknown = null) {
    this.status = status
    this.response = data
    this.onload?.()
  }

  progress(loaded: number, total: number, lengthComputable = true) {
    this.upload.onprogress?.({ loaded, total, lengthComputable })
  }
}

/** Installs the fake request object and forgets requests from earlier specs. */
export function installFakeUploadRequest() {
  FakeUploadRequest.instances = []
  vi.stubGlobal('XMLHttpRequest', FakeUploadRequest)
}

/** The request the client opened in the given order. */
export function uploadRequest(index: number): FakeUploadRequest {
  const request = FakeUploadRequest.instances[index]
  if (!request) throw new Error(`upload request ${index} was not opened`)
  return request
}
