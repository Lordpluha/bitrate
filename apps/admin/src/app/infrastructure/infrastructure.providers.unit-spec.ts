import { provideHttpClient } from '@angular/common/http'
import { provideHttpClientTesting } from '@angular/common/http/testing'
import { TestBed } from '@angular/core/testing'
import { AlbumRepository } from '@domain/album'
import { ArtistRepository } from '@domain/artist'
import { AuditRepository } from '@domain/audit'
import { ExportRepository } from '@domain/export'
import { GenreRepository } from '@domain/genre'
import { ModerationReportRepository } from '@domain/moderation'
import { OverviewRepository } from '@domain/overview'
import { PlaylistRepository } from '@domain/playlist'
import { ReleaseChangeRepository, ReleaseReviewRepository } from '@domain/release-review'
import { RoleRepository } from '@domain/role'
import { StaffRepository, StaffSessionRepository } from '@domain/staff'
import { SupportInboxRepository } from '@domain/support'
import { TrackRepository } from '@domain/track'
import { UserRepository } from '@domain/user'
import { beforeEach, describe, expect, it } from 'vitest'
import { HttpAlbumRepository } from './albums'
import { HttpArtistRepository } from './artists'
import { HttpAuditRepository } from './audit'
import { HttpTrackRepository } from './catalog'
import { HttpExportRepository } from './export'
import { HttpGenreRepository } from './genres'
import { provideAdminInfrastructure } from './infrastructure.providers'
import { HttpModerationReportRepository } from './moderation'
import { HttpOverviewRepository } from './overview'
import { HttpPlaylistRepository } from './playlists'
import { HttpReleaseChangeRepository, HttpReleaseReviewRepository } from './release-review'
import { HttpRoleRepository } from './roles'
import { HttpStaffRepository, HttpStaffSessionRepository } from './staff'
import { HttpSupportInboxRepository } from './support'
import { HttpUserRepository } from './users'

type AbstractType = abstract new (...args: never[]) => object
type ConcreteType = new (...args: never[]) => object

const BINDINGS: ReadonlyArray<readonly [string, AbstractType, ConcreteType]> = [
  ['AlbumRepository', AlbumRepository, HttpAlbumRepository],
  ['ArtistRepository', ArtistRepository, HttpArtistRepository],
  ['AuditRepository', AuditRepository, HttpAuditRepository],
  ['ExportRepository', ExportRepository, HttpExportRepository],
  ['GenreRepository', GenreRepository, HttpGenreRepository],
  ['PlaylistRepository', PlaylistRepository, HttpPlaylistRepository],
  ['ReleaseReviewRepository', ReleaseReviewRepository, HttpReleaseReviewRepository],
  ['ReleaseChangeRepository', ReleaseChangeRepository, HttpReleaseChangeRepository],
  ['ModerationReportRepository', ModerationReportRepository, HttpModerationReportRepository],
  ['SupportInboxRepository', SupportInboxRepository, HttpSupportInboxRepository],
  ['OverviewRepository', OverviewRepository, HttpOverviewRepository],
  ['RoleRepository', RoleRepository, HttpRoleRepository],
  ['StaffRepository', StaffRepository, HttpStaffRepository],
  ['StaffSessionRepository', StaffSessionRepository, HttpStaffSessionRepository],
  ['TrackRepository', TrackRepository, HttpTrackRepository],
  ['UserRepository', UserRepository, HttpUserRepository],
]

describe('provideAdminInfrastructure', () => {
  beforeEach(() => {
    TestBed.resetTestingModule()
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideAdminInfrastructure()],
    })
  })

  it.each(BINDINGS)('binds %s to its HTTP adapter', (_name, port, adapter) => {
    expect(TestBed.inject(port)).toBeInstanceOf(adapter)
  })
})
