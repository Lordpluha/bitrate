import { describe, expect, it, jest } from '@jest/globals'

const getActiveSpan = jest.fn<() => unknown>()
jest.mock('@sentry/nestjs', () => ({ getActiveSpan: () => getActiveSpan() }))

import { traceLogFields } from './trace-log-fields'

describe('traceLogFields', () => {
  it('stamps the line with the ids of the active span', () => {
    getActiveSpan.mockReturnValue({
      spanContext: () => ({
        traceId: '4bf92f3577b34da6a3ce929d0e0e4736',
        spanId: '00f067aa0ba902b7',
      }),
    })

    expect(traceLogFields()).toEqual({
      trace_id: '4bf92f3577b34da6a3ce929d0e0e4736',
      span_id: '00f067aa0ba902b7',
    })
  })

  it('adds nothing when the line is written outside a span', () => {
    getActiveSpan.mockReturnValue(undefined)

    expect(traceLogFields()).toEqual({})
  })
})
