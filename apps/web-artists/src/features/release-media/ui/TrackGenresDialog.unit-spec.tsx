import type { GenreSuggestion } from '@entities/release'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { TrackGenresDialog } from './TrackGenresDialog'
import {
  AMBIENT,
  draftRelease,
  HOUSE,
  POP,
  RELEASE_ID,
  TECHNO,
  TRACK_ID,
} from './testing/releaseFixture'

const save = {
  mutateAsync: vi.fn(),
  reset: vi.fn(),
  isPending: false,
  error: null as Error | null,
}
const catalogue = {
  data: [AMBIENT, HOUSE, POP, TECHNO] as (typeof HOUSE)[] | undefined,
  isPending: false,
  isError: false,
}

const suggestions = {
  data: [] as GenreSuggestion[] | undefined,
}
const suggestionsFor = vi.fn()

vi.mock('@entities/release', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@entities/release')>()),
  useGenres: () => catalogue,
  useGenreSuggestions: (releaseId: string, trackId: string) => {
    suggestionsFor(releaseId, trackId)
    return suggestions
  },
  useSaveTrackGenres: () => save,
}))

beforeAll(() => {
  // jsdom has no modal dialogs.
  HTMLDialogElement.prototype.showModal = function showModal() {
    this.open = true
  }
  HTMLDialogElement.prototype.close = function close() {
    this.open = false
  }
})

beforeEach(() => {
  save.mutateAsync.mockReset().mockResolvedValue(undefined)
  save.error = null
  catalogue.data = [AMBIENT, HOUSE, POP, TECHNO]
  suggestions.data = []
})

const renderDialog = (genres: (typeof HOUSE)[] = [], onSaved = vi.fn()) => {
  render(
    <TrackGenresDialog
      artistId="artist-1"
      onClose={vi.fn()}
      onSaved={onSaved}
      release={draftRelease(genres)}
      trackId={TRACK_ID}
    />,
  )
  return onSaved
}

const saveButton = () => screen.getByRole('button', { name: 'Save genres' })

describe('TrackGenresDialog', () => {
  it('starts from the recording genres and saves the chosen catalogue IDs', async () => {
    const onSaved = renderDialog([HOUSE])
    expect(screen.getByRole('checkbox', { name: 'House' })).toBeChecked()
    fireEvent.click(screen.getByRole('checkbox', { name: 'Techno' }))
    fireEvent.click(saveButton())
    await waitFor(() => expect(onSaved).toHaveBeenCalled())
    expect(save.mutateAsync).toHaveBeenCalledWith({
      id: RELEASE_ID,
      trackId: TRACK_ID,
      genreIds: [HOUSE.id, TECHNO.id],
      expectedUpdatedAt: '2026-11-02T10:00:00.000Z',
    })
  })

  it('allows at most three genres', () => {
    renderDialog([HOUSE, TECHNO, AMBIENT])
    expect(screen.getByRole('checkbox', { name: 'Pop' })).toBeDisabled()
    fireEvent.click(screen.getByRole('checkbox', { name: 'Ambient' }))
    expect(screen.getByRole('checkbox', { name: 'Pop' })).toBeEnabled()
  })

  it('needs at least one genre before saving', () => {
    renderDialog()
    expect(saveButton()).toBeDisabled()
  })

  it('narrows the list by name and keeps chosen genres visible', () => {
    renderDialog([HOUSE])
    fireEvent.change(screen.getByRole('searchbox', { name: 'Find a genre' }), {
      target: { value: 'tech' },
    })
    expect(screen.getByRole('checkbox', { name: 'Techno' })).toBeInTheDocument()
    expect(
      screen.queryByRole('checkbox', { name: 'Pop' }),
    ).not.toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Remove House' }),
    ).toBeInTheDocument()
  })

  describe('suggestions', () => {
    const suggest = (
      genre: typeof HOUSE,
      source: GenreSuggestion['source'],
    ) => ({
      genre,
      source,
    })
    const chip = (name: string) => screen.getByRole('button', { name })

    it('offers suggested genres with their reason and adds one on tap', async () => {
      suggestions.data = [
        suggest(HOUSE, 'FILE_TAG'),
        suggest(TECHNO, 'AUDIO_ANALYSIS'),
      ]
      const onSaved = renderDialog()
      expect(suggestionsFor).toHaveBeenLastCalledWith(RELEASE_ID, TRACK_ID)
      expect(chip('Add House, from the file tags')).toBeEnabled()
      expect(chip('Add Techno, heard in the audio')).toBeEnabled()
      expect(saveButton()).toBeDisabled()

      fireEvent.click(chip('Add House, from the file tags'))
      expect(screen.getByRole('checkbox', { name: 'House' })).toBeChecked()
      expect(
        screen.queryByRole('button', { name: /^Add House/ }),
      ).not.toBeInTheDocument()
      fireEvent.click(saveButton())
      await waitFor(() => expect(onSaved).toHaveBeenCalled())
      expect(save.mutateAsync).toHaveBeenCalledWith(
        expect.objectContaining({ genreIds: [HOUSE.id] }),
      )
    })

    it('hides genres the recording already has', () => {
      suggestions.data = [suggest(HOUSE, 'ARTIST_HISTORY')]
      renderDialog([HOUSE])
      expect(screen.queryByRole('heading', { name: 'Suggested' })).toBeNull()
    })

    it('cannot add a suggestion once three genres are chosen', () => {
      suggestions.data = [suggest(POP, 'ARTIST_HISTORY')]
      renderDialog([HOUSE, TECHNO, AMBIENT])
      expect(chip('Add Pop, one of your usual genres')).toBeDisabled()
    })

    it('shows nothing while suggestions are unavailable', () => {
      suggestions.data = undefined
      renderDialog()
      expect(screen.queryByRole('heading', { name: 'Suggested' })).toBeNull()
      expect(screen.getByRole('checkbox', { name: 'House' })).toBeEnabled()
    })
  })

  it('reports a catalogue that could not load', () => {
    catalogue.data = undefined
    catalogue.isError = true
    renderDialog()
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Genres could not be loaded',
    )
    catalogue.isError = false
  })
})
