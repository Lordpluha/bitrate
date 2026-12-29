import { Readable } from 'node:stream'
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals'
import { CSV_EXPORT_TRUNCATED_HEADER } from './csv-export'
import { sendCsvExport } from './send-csv-export'

describe('sendCsvExport', () => {
  beforeEach(() => {
    jest.useFakeTimers({
      now: new Date('2026-03-01T10:20:30.123Z'),
      doNotFake: ['nextTick', 'queueMicrotask', 'setImmediate'],
    })
  })

  afterEach(() => {
    jest.useRealTimers()
  })

  it.each([true, false])('always sets the truncation header (truncated: %s)', (truncated) => {
    const setHeader = jest.fn()

    sendCsvExport({ setHeader } as never, 'users', {
      stream: Readable.from(['x']),
      truncated,
      rowCount: 1,
    })

    expect(setHeader).toHaveBeenCalledWith(CSV_EXPORT_TRUNCATED_HEADER, String(truncated))
  })

  it('streams the export as a UTF-8 CSV attachment named after the resource and time', () => {
    const stream = Readable.from(['a,b\r\n'])

    const file = sendCsvExport({ setHeader: jest.fn() } as never, 'users', {
      stream,
      truncated: false,
      rowCount: 1,
    })

    expect(file.getStream()).toBe(stream)
    expect(file.getHeaders()).toMatchObject({
      type: 'text/csv; charset=utf-8',
      disposition: 'attachment; filename="users-20260301T102030Z.csv"',
    })
  })
})
