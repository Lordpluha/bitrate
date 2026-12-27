import { describe, expect, it } from '@jest/globals'
import type { MailLocale } from './mail-locale'
import { MAIL_TEMPLATES } from './registry'

const LOCALES: MailLocale[] = ['en', 'uk']
const params = { username: 'listener', url: 'https://example.com/link?token=t' }

describe('MAIL_TEMPLATES', () => {
  it.each(LOCALES)('renders every link template for %s', (locale) => {
    const templates = MAIL_TEMPLATES[locale]

    expect(templates.passwordReset(params).html).toContain(params.url)
    expect(templates.emailVerification(params).html).toContain(params.url)
  })

  it('renders Ukrainian text distinct from the English fallback', () => {
    expect(MAIL_TEMPLATES.uk.passwordReset(params).subject).not.toBe(
      MAIL_TEMPLATES.en.passwordReset(params).subject,
    )
    expect(MAIL_TEMPLATES.uk.emailVerification(params).subject).not.toBe(
      MAIL_TEMPLATES.en.emailVerification(params).subject,
    )
  })
})
