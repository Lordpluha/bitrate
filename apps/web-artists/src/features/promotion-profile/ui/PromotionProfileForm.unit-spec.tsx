import type { PromotionProfile } from '@entities/promotion'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { PromotionProfileForm } from './PromotionProfileForm'

const put = vi.hoisted(() => vi.fn())
vi.mock('@shared/api/fetchClient', () => ({
  clientFetchClient: { PUT: put },
}))

const profile: PromotionProfile = {
  goal: 'BUZZ',
  channels: ['INSTAGRAM'],
  weeklyHours: 3,
  countries: ['UA'],
  audience: null,
  voiceWords: ['calm'],
  voiceExamples: [],
  voiceForm: 'NEUTRAL',
  updatedAt: '2026-12-01T10:00:00Z',
}

function show(saved: PromotionProfile | null) {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <PromotionProfileForm artistId="artist-1" profile={saved} />
    </QueryClientProvider>,
  )
  return userEvent.setup()
}

describe('PromotionProfileForm voice form', () => {
  beforeEach(() => put.mockReset())

  it('starts as neutral for an artist without a profile', () => {
    show(null)
    expect(
      screen.getByRole('group', { name: 'How you write about yourself' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('radio', { name: /^Neutral/ })).toBeChecked()
  })

  it('saves the form the artist chose', async () => {
    put.mockResolvedValue({
      data: { ...profile, voiceForm: 'FEMININE' },
      response: new Response(null, { status: 200 }),
    })
    const user = show(profile)
    await user.click(screen.getByRole('radio', { name: /^Feminine/ }))
    await user.click(screen.getByRole('button', { name: 'Save profile' }))
    await waitFor(() => expect(put).toHaveBeenCalledOnce())
    expect(put.mock.calls[0]?.[1]).toMatchObject({
      body: { voiceForm: 'FEMININE', goal: 'BUZZ' },
    })
    await waitFor(() =>
      expect(screen.getByRole('radio', { name: /^Feminine/ })).toBeChecked(),
    )
  })
})
