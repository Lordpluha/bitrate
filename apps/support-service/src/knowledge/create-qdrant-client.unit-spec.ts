import { QdrantClient } from '@qdrant/js-client-rest'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createQdrantClient } from './create-qdrant-client.js'

vi.mock('@qdrant/js-client-rest', () => ({ QdrantClient: vi.fn() }))

const QdrantClientMock = vi.mocked(QdrantClient)

describe('createQdrantClient', () => {
  beforeEach(() => {
    QdrantClientMock.mockClear()
  })

  it('connects to the URL without the per-start compatibility request', () => {
    const client = createQdrantClient({ qdrantUrl: 'http://qdrant:6333' })

    expect(client).toBeInstanceOf(QdrantClientMock)
    expect(QdrantClientMock).toHaveBeenCalledWith({
      url: 'http://qdrant:6333',
      checkCompatibility: false,
    })
  })

  it('authenticates with the API key when one is configured', () => {
    createQdrantClient({ qdrantUrl: 'http://qdrant:6333', qdrantApiKey: 'q-key' })

    expect(QdrantClientMock).toHaveBeenCalledWith({
      url: 'http://qdrant:6333',
      checkCompatibility: false,
      apiKey: 'q-key',
    })
  })
})
