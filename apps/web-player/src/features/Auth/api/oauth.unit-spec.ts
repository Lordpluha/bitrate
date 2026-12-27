import { describe, expect, it } from 'vitest'
import { getOAuthUrl } from './oauth'

describe('getOAuthUrl', () => {
  it('does not restore an account unless asked to', () => {
    const url = getOAuthUrl('google', { acceptLegal: true })

    expect(url.endsWith('/api/v1/auth/oauth/google?acceptLegal=true')).toBe(
      true,
    )
  })

  it('leaves the query out when nothing is asked', () => {
    const url = getOAuthUrl('facebook', { acceptLegal: false })

    expect(url.endsWith('/api/v1/auth/oauth/facebook')).toBe(true)
  })

  it('asks the API to cancel a pending deletion', () => {
    const url = getOAuthUrl('google', {
      acceptLegal: false,
      restoreAccount: true,
    })

    expect(url.endsWith('/api/v1/auth/oauth/google?restoreAccount=true')).toBe(
      true,
    )
  })
})
