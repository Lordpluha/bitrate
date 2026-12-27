import { TestBed } from '@angular/core/testing'
import { PlaylistRepository } from '@domain/playlist'
import { ActionNotAllowedError } from '@domain/shared'
import { playlist, StubPlaylistRepository } from '@testing/playlist'
import { beforeEach, describe, expect, it } from 'vitest'
import { RestorePlaylistUseCase } from './restore-playlist.use-case'
import { SetPlaylistVisibilityUseCase } from './set-playlist-visibility.use-case'
import { TakeDownPlaylistUseCase } from './take-down-playlist.use-case'

const ID = '3f2504e0-4f89-41d3-9a0c-0305e82c3301'

describe('playlist write use cases', () => {
  let playlists: StubPlaylistRepository

  beforeEach(() => {
    playlists = new StubPlaylistRepository()
    playlists.setVisibilityMock.mockResolvedValue(undefined)
    playlists.takeDownMock.mockResolvedValue(undefined)
    playlists.restoreMock.mockResolvedValue(undefined)
    TestBed.resetTestingModule()
    TestBed.configureTestingModule({
      providers: [{ provide: PlaylistRepository, useValue: playlists }],
    })
  })

  it('hides a public playlist, forwarding the reason', async () => {
    await TestBed.inject(SetPlaylistVisibilityUseCase).execute({
      playlist: playlist(),
      isPublic: false,
      reason: 'misleading',
    })

    expect(playlists.setVisibilityMock).toHaveBeenCalledWith({
      id: ID,
      isPublic: false,
      reason: 'misleading',
    })
  })

  it('refuses to hide a playlist that is already private, without calling the API', async () => {
    await expect(
      TestBed.inject(SetPlaylistVisibilityUseCase).execute({
        playlist: playlist({ isPublic: false }),
        isPublic: false,
      }),
    ).rejects.toThrow(ActionNotAllowedError)
    expect(playlists.setVisibilityMock).not.toHaveBeenCalled()
  })

  it('un-hides a private playlist', async () => {
    await TestBed.inject(SetPlaylistVisibilityUseCase).execute({
      playlist: playlist({ isPublic: false }),
      isPublic: true,
    })

    expect(playlists.setVisibilityMock).toHaveBeenCalledWith({
      id: ID,
      isPublic: true,
      reason: undefined,
    })
  })

  it('refuses to un-hide a playlist that is already public, without calling the API', async () => {
    await expect(
      TestBed.inject(SetPlaylistVisibilityUseCase).execute({
        playlist: playlist(),
        isPublic: true,
      }),
    ).rejects.toThrow(ActionNotAllowedError)
    expect(playlists.setVisibilityMock).not.toHaveBeenCalled()
  })

  it('takes down an active playlist, forwarding the reason', async () => {
    await TestBed.inject(TakeDownPlaylistUseCase).execute({
      playlist: playlist(),
      reason: 'spam',
    })

    expect(playlists.takeDownMock).toHaveBeenCalledWith({ id: ID, reason: 'spam' })
  })

  it('refuses to take down a playlist already taken down, without calling the API', async () => {
    await expect(
      TestBed.inject(TakeDownPlaylistUseCase).execute({
        playlist: playlist({ takenDownAt: new Date() }),
      }),
    ).rejects.toThrow(ActionNotAllowedError)
    expect(playlists.takeDownMock).not.toHaveBeenCalled()
  })

  it('restores a taken-down playlist without touching its visibility', async () => {
    await TestBed.inject(RestorePlaylistUseCase).execute({
      playlist: playlist({ isPublic: false, takenDownAt: new Date() }),
      reason: 'appeal upheld',
    })

    expect(playlists.restoreMock).toHaveBeenCalledWith({ id: ID, reason: 'appeal upheld' })
    expect(playlists.setVisibilityMock).not.toHaveBeenCalled()
  })

  it('refuses to restore a playlist that is not taken down, without calling the API', async () => {
    await expect(
      TestBed.inject(RestorePlaylistUseCase).execute({ playlist: playlist() }),
    ).rejects.toThrow(ActionNotAllowedError)
    expect(playlists.restoreMock).not.toHaveBeenCalled()
  })
})
