import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { SocialAuthButtons } from './SocialAuthButtons'

const CHECKBOX = /at least 16 years old/i
const CONSENT_REQUIRED =
  'Accept the Terms of Use, Community Guidelines and Artist Agreement to continue.'

describe('SocialAuthButtons', () => {
  it.each(['Continue with Google', 'Continue with Facebook'])(
    '%s does not leave before the documents are accepted, and says acceptance is required',
    async (label) => {
      const user = userEvent.setup()
      render(<SocialAuthButtons />)

      const checkbox = screen.getByRole('checkbox', { name: CHECKBOX })
      expect(checkbox).not.toBeChecked()
      expect(
        screen.queryByRole('link', { name: label }),
      ).not.toBeInTheDocument()
      expect(screen.queryByRole('alert')).not.toBeInTheDocument()

      const button = screen.getByRole('button', { name: label })
      expect(button).toBeEnabled()
      await user.click(button)

      expect(screen.getByRole('alert')).toHaveTextContent(CONSENT_REQUIRED)
      expect(checkbox).toHaveAttribute('aria-invalid', 'true')
      expect(checkbox).toHaveFocus()
    },
  )

  it('drops the explanation once the box is ticked', async () => {
    const user = userEvent.setup()
    render(<SocialAuthButtons />)

    await user.click(
      screen.getByRole('button', { name: 'Continue with Google' }),
    )
    await user.click(screen.getByRole('checkbox', { name: CHECKBOX }))

    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it.each([
    ['Continue with Google', '/api/v1/artists/auth/oauth/google'],
    ['Continue with Facebook', '/api/v1/artists/auth/oauth/facebook'],
  ])(
    '%s starts the flow with both acceptances once ticked',
    async (label, path) => {
      const user = userEvent.setup()
      render(<SocialAuthButtons />)

      await user.click(screen.getByRole('checkbox', { name: CHECKBOX }))

      const href = screen
        .getByRole('link', { name: label })
        .getAttribute('href')
      expect(href).toContain(path)
      expect(href).toContain('?acceptLegal=true&acceptArtistAgreement=true')
    },
  )

  it('links the checkbox text to all three documents', () => {
    render(<SocialAuthButtons />)

    expect(screen.getByRole('link', { name: 'Terms of Use' })).toHaveAttribute(
      'href',
      '/legal/terms',
    )
    expect(
      screen.getByRole('link', { name: 'Privacy Policy' }),
    ).toHaveAttribute('href', '/legal/privacy')
    expect(
      screen.getByRole('link', { name: 'Artist Agreement' }),
    ).toHaveAttribute('href', '/legal/artist-agreement')
    expect(
      screen.getByRole('link', { name: 'Community Guidelines' }),
    ).toHaveAttribute('href', '/legal/community')
  })

  it('opens the documents in a new tab', () => {
    render(<SocialAuthButtons />)

    for (const link of screen.getAllByRole('link')) {
      expect(link).toHaveAttribute('target', '_blank')
    }
  })
})
