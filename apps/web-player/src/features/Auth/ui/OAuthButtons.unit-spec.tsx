import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { OAuthButtons } from './OAuthButtons'

const GOOGLE = 'Continue with Google'
const CONSENT_REQUIRED =
  'You must accept the Terms of Use and Community Guidelines'

describe('OAuthButtons', () => {
  describe('on its own (sign-in)', () => {
    it('does not leave until the documents are accepted, but explains why when clicked', async () => {
      const user = userEvent.setup()
      render(<OAuthButtons />)

      const checkbox = screen.getByRole('checkbox', {
        name: /at least 16 years old/i,
      })
      expect(checkbox).not.toBeChecked()
      expect(
        screen.queryByRole('link', { name: GOOGLE }),
      ).not.toBeInTheDocument()
      expect(screen.queryByRole('alert')).not.toBeInTheDocument()

      const google = screen.getByRole('button', { name: GOOGLE })
      expect(google).toBeEnabled()
      await user.click(google)

      expect(screen.getByRole('alert')).toHaveTextContent(CONSENT_REQUIRED)
      expect(checkbox).toHaveAttribute('aria-invalid', 'true')
      expect(checkbox).toHaveFocus()
    })

    it('explains the same for the other live providers', async () => {
      const user = userEvent.setup()
      render(<OAuthButtons />)

      await user.click(
        screen.getByRole('button', { name: 'Continue with Facebook' }),
      )

      expect(screen.getByRole('alert')).toHaveTextContent(CONSENT_REQUIRED)
    })

    it('drops the explanation once the box is ticked', async () => {
      const user = userEvent.setup()
      render(<OAuthButtons />)

      await user.click(screen.getByRole('button', { name: GOOGLE }))
      await user.click(
        screen.getByRole('checkbox', { name: /at least 16 years old/i }),
      )

      expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    })

    it('unlocks them, with the acceptance in the start URL, once ticked', async () => {
      const user = userEvent.setup()
      render(<OAuthButtons />)

      await user.click(
        screen.getByRole('checkbox', { name: /at least 16 years old/i }),
      )

      expect(screen.getByRole('link', { name: GOOGLE })).toHaveAttribute(
        'href',
        expect.stringContaining('/api/v1/auth/oauth/google?acceptLegal=true'),
      )
    })

    it('links the checkbox text to both documents', () => {
      render(<OAuthButtons />)

      expect(
        screen.getByRole('link', { name: 'Terms of Use' }),
      ).toHaveAttribute('href', '/legal/terms')
      expect(
        screen.getByRole('link', { name: 'Privacy Policy' }),
      ).toHaveAttribute('href', '/legal/privacy')
    })
  })

  describe('under a form that already has the checkbox (registration)', () => {
    it('adds no second checkbox and asks the form to show its error when clicked unaccepted', async () => {
      const user = userEvent.setup()
      const onConsentMissing = vi.fn()
      render(
        <OAuthButtons accepted={false} onConsentMissing={onConsentMissing} />,
      )

      expect(screen.queryByRole('checkbox')).not.toBeInTheDocument()
      expect(
        screen.queryByRole('link', { name: GOOGLE }),
      ).not.toBeInTheDocument()
      await user.click(screen.getByRole('button', { name: GOOGLE }))

      expect(onConsentMissing).toHaveBeenCalledTimes(1)
    })

    it('unlocks as soon as the form box is ticked', () => {
      render(<OAuthButtons accepted />)

      expect(screen.getByRole('link', { name: GOOGLE })).toHaveAttribute(
        'href',
        expect.stringContaining('acceptLegal=true'),
      )
    })
  })
})
