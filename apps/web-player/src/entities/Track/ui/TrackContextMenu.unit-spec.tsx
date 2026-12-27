import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

vi.mock('@/entities/Taste', () => ({ useTasteFeedback: () => vi.fn() }))

import { TrackContextMenu } from './TrackContextMenu'

type MenuOverrides = { onStartRadio?: () => void }

const renderMenu = ({ onStartRadio }: MenuOverrides = {}) => {
  const onClose = vi.fn()
  render(
    <TrackContextMenu
      isPlaying={false}
      onAddToQueue={vi.fn()}
      onClose={onClose}
      onPlay={vi.fn()}
      onStartRadio={onStartRadio}
      position={{ left: 0, top: 0 }}
      trackId="t1"
    />,
  )
  return { onClose }
}

describe('TrackContextMenu', () => {
  it('starts a station from the track and closes', async () => {
    const onStartRadio = vi.fn()
    const { onClose } = renderMenu({ onStartRadio })

    await userEvent.click(screen.getByRole('menuitem', { name: 'Start radio' }))

    expect(onStartRadio).toHaveBeenCalledTimes(1)
    expect(onClose).toHaveBeenCalled()
  })

  it('offers no station where the list cannot start one', () => {
    renderMenu()

    expect(
      screen.queryByRole('menuitem', { name: 'Start radio' }),
    ).not.toBeInTheDocument()
  })
})
