import { describe, expect, it } from '@jest/globals'
import { handoffQuestionIds } from './handoff-questions'

const user = (id: string) => ({ id, role: 'USER' as const, outcome: null })
const bot = (id: string, outcome: 'ANSWERED' | 'UNGROUNDED' | 'HANDED_OFF' | null) => ({
  id,
  role: 'ASSISTANT' as const,
  outcome,
})

describe('handoffQuestionIds', () => {
  it('marks the question behind a reply without sources when the user accepts the handoff', () => {
    const history = [
      user('delete'),
      bot('a1', 'ANSWERED'),
      user('crypto'),
      bot('a2', 'UNGROUNDED'),
      user('yes'),
      bot('a3', 'HANDED_OFF'),
    ]

    expect(handoffQuestionIds(history)).toEqual(['crypto'])
  })

  it('marks the request itself when the user asks for a person directly', () => {
    const history = [user('q1'), bot('a1', 'ANSWERED'), user('person'), bot('a2', 'HANDED_OFF')]

    expect(handoffQuestionIds(history)).toEqual(['person'])
  })

  it('marks nothing without a handoff, and ignores operator messages between turns', () => {
    const history = [
      user('q1'),
      bot('a1', 'UNGROUNDED'),
      { id: 'op', role: 'OPERATOR' as const, outcome: null },
    ]

    expect(handoffQuestionIds(history)).toEqual([])
  })
})
