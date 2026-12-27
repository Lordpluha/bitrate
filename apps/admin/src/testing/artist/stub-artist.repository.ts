import { vi } from 'vitest'
import { ArtistRepository } from '@domain/artist'
import { notStubbed } from '../not-stubbed'

/** `ArtistRepository` with every method a `vi.fn`; an unstubbed call throws, naming the method. */
export class StubArtistRepository extends ArtistRepository {
  readonly listMock = vi.fn<ArtistRepository['list']>(notStubbed('ArtistRepository.list'))
  readonly getByIdMock = vi.fn<ArtistRepository['getById']>(notStubbed('ArtistRepository.getById'))
  readonly setVerificationMock = vi.fn<ArtistRepository['setVerification']>(
    notStubbed('ArtistRepository.setVerification'),
  )
  readonly setPromotionMock = vi.fn<ArtistRepository['setPromotion']>(
    notStubbed('ArtistRepository.setPromotion'),
  )
  readonly deactivateMock = vi.fn<ArtistRepository['deactivate']>(
    notStubbed('ArtistRepository.deactivate'),
  )
  readonly restoreMock = vi.fn<ArtistRepository['restore']>(notStubbed('ArtistRepository.restore'))
  readonly revokeSessionsMock = vi.fn<ArtistRepository['revokeSessions']>(
    notStubbed('ArtistRepository.revokeSessions'),
  )
  readonly listTracksMock = vi.fn<ArtistRepository['listTracks']>(
    notStubbed('ArtistRepository.listTracks'),
  )
  readonly listAlbumsMock = vi.fn<ArtistRepository['listAlbums']>(
    notStubbed('ArtistRepository.listAlbums'),
  )

  override list(
    ...args: Parameters<ArtistRepository['list']>
  ): ReturnType<ArtistRepository['list']> {
    return this.listMock(...args)
  }

  override getById(
    ...args: Parameters<ArtistRepository['getById']>
  ): ReturnType<ArtistRepository['getById']> {
    return this.getByIdMock(...args)
  }

  override setVerification(
    ...args: Parameters<ArtistRepository['setVerification']>
  ): ReturnType<ArtistRepository['setVerification']> {
    return this.setVerificationMock(...args)
  }

  override setPromotion(
    ...args: Parameters<ArtistRepository['setPromotion']>
  ): ReturnType<ArtistRepository['setPromotion']> {
    return this.setPromotionMock(...args)
  }

  override deactivate(
    ...args: Parameters<ArtistRepository['deactivate']>
  ): ReturnType<ArtistRepository['deactivate']> {
    return this.deactivateMock(...args)
  }

  override restore(
    ...args: Parameters<ArtistRepository['restore']>
  ): ReturnType<ArtistRepository['restore']> {
    return this.restoreMock(...args)
  }

  override revokeSessions(
    ...args: Parameters<ArtistRepository['revokeSessions']>
  ): ReturnType<ArtistRepository['revokeSessions']> {
    return this.revokeSessionsMock(...args)
  }

  override listTracks(
    ...args: Parameters<ArtistRepository['listTracks']>
  ): ReturnType<ArtistRepository['listTracks']> {
    return this.listTracksMock(...args)
  }

  override listAlbums(
    ...args: Parameters<ArtistRepository['listAlbums']>
  ): ReturnType<ArtistRepository['listAlbums']> {
    return this.listAlbumsMock(...args)
  }
}
