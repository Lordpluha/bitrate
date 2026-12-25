import { describe, expect, it } from 'vitest'
import { notificationListSchema } from './notification.schema'

const notice = {
  id: 'n1',
  kind: 'RELEASE_APPROVED',
  actionRequired: false,
  releaseId: '0b0e6c1a-3c1f-4f7e-9b4a-2d6f2b6b9c10',
  releaseTitle: 'Night Drive',
  at: '2026-12-01T10:00:00+02:00',
  unread: true,
}

const list = (data: unknown) => ({
  data,
  unread: 1,
  seenAt: '2026-12-01T08:00:00+02:00',
})

describe('notificationListSchema', () => {
  it('keeps workspace notices and timestamps with a UTC offset', () => {
    const parsed = notificationListSchema.parse(list([notice]))

    expect(parsed).toEqual(list([notice]))
  })

  it('drops task notices the workspace no longer shows', () => {
    const parsed = notificationListSchema.parse(
      list([
        { ...notice, id: 'task-1', kind: 'TASK_OVERDUE' },
        notice,
        { ...notice, id: 'task-2', kind: 'TASK_DUE_SOON' },
      ]),
    )

    expect(parsed.data.map((item) => item.id)).toEqual(['n1'])
  })

  it('rejects malformed entries instead of throwing on them', () => {
    for (const entry of [null, 5, 'notice']) {
      expect(notificationListSchema.safeParse(list([entry])).success).toBe(
        false,
      )
    }
  })

  it('rejects a kind the workspace does not know', () => {
    const result = notificationListSchema.safeParse(
      list([{ ...notice, kind: 'SOMETHING_ELSE' }]),
    )

    expect(result.success).toBe(false)
  })

  it('caps the list at 30 notices', () => {
    const notices = (count: number) =>
      Array.from({ length: count }, (_, index) => ({
        ...notice,
        id: `n${index}`,
      }))

    expect(notificationListSchema.safeParse(list(notices(30))).success).toBe(
      true,
    )
    expect(notificationListSchema.safeParse(list(notices(31))).success).toBe(
      false,
    )
  })

  it('accepts a list nobody has opened yet', () => {
    const parsed = notificationListSchema.parse({ ...list([]), seenAt: null })

    expect(parsed).toEqual({ data: [], unread: 1, seenAt: null })
  })
})
