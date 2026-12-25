import { renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

const { captureException } = vi.hoisted(() => ({ captureException: vi.fn() }))
vi.mock('@sentry/nextjs', () => ({ captureException }))

import { useReportError } from './useReportError'

type Props = { error: Error }

describe('useReportError', () => {
  afterEach(() => {
    captureException.mockReset()
  })

  it('reports each caught error to Sentry once', () => {
    const first = new Error('first')
    const { rerender } = renderHook((props: Props) => useReportError(props), {
      initialProps: { error: first },
    })

    expect(captureException).toHaveBeenCalledTimes(1)
    expect(captureException).toHaveBeenCalledWith(first)

    rerender({ error: first })
    expect(captureException).toHaveBeenCalledTimes(1)

    const second = new Error('second')
    rerender({ error: second })
    expect(captureException).toHaveBeenCalledTimes(2)
    expect(captureException).toHaveBeenLastCalledWith(second)
  })
})
