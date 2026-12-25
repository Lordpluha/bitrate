import { describe, expect, it } from '@jest/globals'
import { assertAllowedEnvironment } from './seed-admin.guard'

/** The refusal message for a non-local database, or `undefined` when the guard allows it. */
function refusal(env: NodeJS.ProcessEnv): string | undefined {
  try {
    assertAllowedEnvironment({ NODE_ENV: 'development', ...env })
    return undefined
  } catch (error) {
    return error instanceof Error ? error.message : String(error)
  }
}

describe('assertAllowedEnvironment refusal message', () => {
  it('names the remote host without echoing credentials', () => {
    const message = refusal({ DATABASE_URL: 'postgresql://admin:s3cret@db.example.com:5432/x' })

    expect(message).toContain('(db.example.com)')
    expect(message).not.toContain('s3cret')
  })

  it.each([
    ['missing', undefined],
    ['empty', ''],
  ])('says no DATABASE_URL is set when it is %s', (_label, url) => {
    expect(refusal({ DATABASE_URL: url })).toContain('(no DATABASE_URL set)')
  })

  it('says the DATABASE_URL is unparseable', () => {
    expect(refusal({ DATABASE_URL: 'not-a-url' })).toContain('(an unparseable DATABASE_URL)')
  })

  it('says the DATABASE_URL has no host', () => {
    expect(refusal({ DATABASE_URL: 'postgresql:///bitrate' })).toContain(
      '(a DATABASE_URL with no host)',
    )
  })

  it.each(['127.0.0.1', '[::1]', 'bitrate-postgres'])('treats %s as local', (host) => {
    expect(refusal({ DATABASE_URL: `postgresql://a:b@${host}:5432/x` })).toBeUndefined()
  })
})
