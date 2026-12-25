import { describe, expect, it } from 'vitest'
import type { ModelToolCall } from '../ports.js'
import { toAiMessage } from './to-ai-message.js'

const call: ModelToolCall = { id: 'c1', name: 'search_knowledge', input: { query: 'refund' } }
const toolCallPart = {
  type: 'tool-call',
  toolCallId: 'c1',
  toolName: 'search_knowledge',
  input: { query: 'refund' },
}

describe('toAiMessage', () => {
  it('keeps a user message as plain text', () => {
    expect(toAiMessage({ role: 'user', content: 'Hi' })).toEqual({ role: 'user', content: 'Hi' })
  })

  it('keeps an assistant message without tool calls as plain text', () => {
    expect(toAiMessage({ role: 'assistant', content: 'Sure.' })).toEqual({
      role: 'assistant',
      content: 'Sure.',
    })
  })

  it('keeps an assistant message with an empty tool call list as plain text', () => {
    expect(toAiMessage({ role: 'assistant', content: 'Sure.', toolCalls: [] })).toEqual({
      role: 'assistant',
      content: 'Sure.',
    })
  })

  it('turns tool calls of a silent assistant step into tool-call parts only', () => {
    expect(toAiMessage({ role: 'assistant', content: '', toolCalls: [call] })).toEqual({
      role: 'assistant',
      content: [toolCallPart],
    })
  })

  it('puts the text before the tool calls when the assistant said something', () => {
    expect(toAiMessage({ role: 'assistant', content: 'Let me check.', toolCalls: [call] })).toEqual(
      {
        role: 'assistant',
        content: [{ type: 'text', text: 'Let me check.' }, toolCallPart],
      },
    )
  })

  it('wraps a tool result as text output of the matching call', () => {
    expect(
      toAiMessage({
        role: 'tool',
        toolCallId: 'c1',
        toolName: 'search_knowledge',
        content: '<article/>',
      }),
    ).toEqual({
      role: 'tool',
      content: [
        {
          type: 'tool-result',
          toolCallId: 'c1',
          toolName: 'search_knowledge',
          output: { type: 'text', value: '<article/>' },
        },
      ],
    })
  })
})
