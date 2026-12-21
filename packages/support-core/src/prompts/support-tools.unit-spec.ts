import { describe, expect, it } from 'vitest'
import { HANDOFF_TOOL, SEARCH_TOOL, SUPPORT_TOOLS } from './support-tools.js'

const schemaOf = (name: string) => SUPPORT_TOOLS.find((tool) => tool.name === name)?.inputSchema

describe('SUPPORT_TOOLS', () => {
  it.each([
    [SEARCH_TOOL, 'query'],
    [HANDOFF_TOOL, 'reason'],
  ])('%s takes exactly one required string field %s', (name, field) => {
    const schema = schemaOf(name)

    expect(schema?.type).toBe('object')
    expect(Object.keys(schema?.properties ?? {})).toEqual([field])
    expect(schema?.properties[field]?.type).toBe('string')
    expect(schema?.properties[field]?.description).toEqual(expect.any(String))
    expect(schema?.required).toEqual([field])
    expect(schema?.additionalProperties).toBe(false)
  })
})
