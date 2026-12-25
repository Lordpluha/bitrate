import { beforeEach, describe, expect, it, vi } from 'vitest'

/** A fresh module per test: the environment is module state other specs configure. */
const loadEnvironment = () => import('./environment')

describe('CMAF engine environment', () => {
  beforeEach(() => {
    vi.resetModules()
  })

  it('starts with no storage and tracing off', async () => {
    const { getCmafEngineEnvironment } = await loadEnvironment()

    expect(getCmafEngineEnvironment()).toStrictEqual({ storage: null, debugByDefault: false })
  })

  it('keeps the fields a host leaves out', async () => {
    const { configureCmafEngine, getCmafEngineEnvironment } = await loadEnvironment()
    const storage = { getItem: () => null, setItem: () => undefined }

    configureCmafEngine({ storage })

    expect(getCmafEngineEnvironment()).toStrictEqual({ storage, debugByDefault: false })
  })
})
