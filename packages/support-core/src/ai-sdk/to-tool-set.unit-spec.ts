import { describe, expect, it } from 'vitest'
import type { ToolSpec } from '../ports.js'
import { toToolSet } from './to-tool-set.js'

const spec: ToolSpec = {
  name: 'search_knowledge',
  description: 'Search the help center.',
  inputSchema: {
    type: 'object',
    properties: { query: { type: 'string', description: 'What to look for.' } },
    required: ['query'],
    additionalProperties: false,
  },
}

describe('toToolSet', () => {
  it('declares each tool by name with its description and input schema, without execute', () => {
    const tools = toToolSet([spec])

    expect(Object.keys(tools)).toEqual(['search_knowledge'])
    expect(tools.search_knowledge?.description).toBe('Search the help center.')
    expect(tools.search_knowledge?.inputSchema).toBeDefined()
    expect(tools.search_knowledge?.execute).toBeUndefined()
  })
})
