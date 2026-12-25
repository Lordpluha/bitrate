import { queryClient } from './query-client'
import { shouldRetryQuery } from './should-retry-query'

describe('queryClient', () => {
  it('retries queries by the shared policy and keeps them fresh for a minute', () => {
    const { queries } = queryClient.getDefaultOptions()
    expect(queries?.retry).toBe(shouldRetryQuery)
    expect(queries?.staleTime).toBe(60_000)
  })

  it('never retries a mutation', () => {
    expect(queryClient.getDefaultOptions().mutations?.retry).toBe(false)
  })
})
