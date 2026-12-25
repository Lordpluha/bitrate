import { describe, expect, it, jest } from '@jest/globals'
import { loadSupportModels } from './load-support-models'

const createSupportModels = jest.fn()

jest.mock('@bitrate/support-core/ai-sdk', () => ({ createSupportModels }), { virtual: true })

describe('loadSupportModels', () => {
  it('loads the AI SDK adapters of the support core', async () => {
    const models = await loadSupportModels()

    expect(models.createSupportModels).toBe(createSupportModels)
  })
})
