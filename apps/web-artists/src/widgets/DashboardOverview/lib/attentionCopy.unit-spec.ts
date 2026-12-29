import type { DashboardAttention } from '@entities/dashboard'
import type { I18n } from '@shared/i18n'
import { describe, expect, it } from 'vitest'
import { attentionCopy } from './attentionCopy'

/** Echoes the key and its values so a test sees exactly what was asked for. */
const i18n: Pick<I18n, 't' | 'tp'> = {
  t: (key, values) => (values ? `${key} ${JSON.stringify(values)}` : key),
  tp: ({ count, key, values }) =>
    `${key}#${count}${values ? ` ${JSON.stringify(values)}` : ''}`,
}

const releaseId = '019a0000-0000-7000-8000-000000000301'

describe('attentionCopy', () => {
  it('counts the blockers of a named draft', () => {
    const item: DashboardAttention = {
      kind: 'BLOCKERS',
      releaseId,
      releaseTitle: 'Night Drive',
      count: 3,
    }
    expect(attentionCopy(item, i18n)).toEqual({
      title: 'dashboard.attention.blockers#3 {"title":"Night Drive"}',
      detail: 'dashboard.attention.requiredBefore',
    })
  })

  it('falls back to no blockers and "a draft" when the API omits them', () => {
    expect(attentionCopy({ kind: 'BLOCKERS' }, i18n)).toEqual({
      title:
        'dashboard.attention.blockers#0 {"title":"dashboard.attention.aDraft"}',
      detail: 'dashboard.attention.requiredBefore',
    })
  })

  it('names the release whose changes were requested', () => {
    const item: DashboardAttention = {
      kind: 'CHANGES_REQUESTED',
      releaseId,
      releaseTitle: 'Night Drive',
    }
    expect(attentionCopy(item, i18n)).toEqual({
      title: 'dashboard.attention.changes {"title":"Night Drive"}',
      detail: 'dashboard.attention.feedback',
    })
  })

  it('says "a release" when the requested changes have no title', () => {
    expect(attentionCopy({ kind: 'CHANGES_REQUESTED' }, i18n)).toEqual({
      title:
        'dashboard.attention.changes {"title":"dashboard.attention.aRelease"}',
      detail: 'dashboard.attention.feedback',
    })
  })
})
