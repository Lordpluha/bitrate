import { TestBed } from '@angular/core/testing'
import { AlbumRepository } from '@domain/album'
import { ActionNotAllowedError } from '@domain/shared'
import { album, StubAlbumRepository } from '@testing/album'
import { beforeEach, describe, expect, it } from 'vitest'
import { RestoreAlbumUseCase } from './restore-album.use-case'
import { TakeDownAlbumUseCase } from './take-down-album.use-case'

describe('album take-down use cases', () => {
  let albums: StubAlbumRepository

  beforeEach(() => {
    albums = new StubAlbumRepository()
    albums.takeDownMock.mockResolvedValue(undefined)
    albums.restoreMock.mockResolvedValue(undefined)
    TestBed.resetTestingModule()
    TestBed.configureTestingModule({
      providers: [{ provide: AlbumRepository, useValue: albums }],
    })
  })

  it('takes down an active album, forwarding the reason', async () => {
    await TestBed.inject(TakeDownAlbumUseCase).execute({
      album: album(),
      reason: 'rights claim',
    })

    expect(albums.takeDownMock).toHaveBeenCalledWith({
      id: '3f2504e0-4f89-41d3-9a0c-0305e82c3301',
      reason: 'rights claim',
    })
  })

  it('refuses to take down an album already taken down, without calling the API', async () => {
    const already = album({ takenDownAt: new Date('2026-09-10T08:00:00.000Z') })

    await expect(TestBed.inject(TakeDownAlbumUseCase).execute({ album: already })).rejects.toThrow(
      ActionNotAllowedError,
    )
    expect(albums.takeDownMock).not.toHaveBeenCalled()
  })

  it('restores a taken-down album', async () => {
    await TestBed.inject(RestoreAlbumUseCase).execute({
      album: album({ takenDownAt: new Date('2026-09-10T08:00:00.000Z') }),
      reason: 'appeal upheld',
    })

    expect(albums.restoreMock).toHaveBeenCalledWith({
      id: '3f2504e0-4f89-41d3-9a0c-0305e82c3301',
      reason: 'appeal upheld',
    })
  })

  it('refuses to restore an album that is not taken down, without calling the API', async () => {
    await expect(TestBed.inject(RestoreAlbumUseCase).execute({ album: album() })).rejects.toThrow(
      ActionNotAllowedError,
    )
    expect(albums.restoreMock).not.toHaveBeenCalled()
  })
})
