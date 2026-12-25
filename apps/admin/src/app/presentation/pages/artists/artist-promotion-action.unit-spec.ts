import { provideZonelessChangeDetection } from '@angular/core'
import { TestBed } from '@angular/core/testing'
import { ToggleArtistPromotionUseCase } from '@application/artists'
import { SessionStore } from '@application/session'
import type { Permission } from '@domain/access'
import type { ArtistDetail } from '@domain/artist'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ArtistPromotionAction } from './artist-promotion-action'
import { provideTestTransloco } from '@testing/transloco'

const STAFF = {
  id: '3f2504e0-4f89-41d3-9a0c-0305e82c3301',
  email: 'ops@bitrate.me',
  username: 'ops',
  roleId: 'c1b1d2e3-4f5a-4b6c-8d7e-9f0a1b2c3d4e',
  roleName: 'MODERATOR',
  permissions: [] as Permission[],
}

function artist(overrides: Partial<ArtistDetail> = {}): ArtistDetail {
  return {
    id: '7b2504e0-4f89-41d3-9a0c-0305e82c3302',
    username: 'kite',
    email: 'kite@example.com',
    verified: false,
    promotionEnabled: false,
    monthlyListeners: 0,
    country: null,
    createdAt: new Date('2026-09-01T09:59:00.000Z'),
    deactivatedAt: null,
    counts: { tracks: 0, albums: 0, activeSessions: 0, openReports: 0 },
    ...overrides,
  }
}

const execute = vi.fn<(artist: ArtistDetail) => Promise<ArtistDetail>>()

function render(value: ArtistDetail, permissions: Permission[]) {
  TestBed.resetTestingModule()
  TestBed.configureTestingModule({
    providers: [
      provideZonelessChangeDetection(),
      provideTestTransloco(),
      { provide: ToggleArtistPromotionUseCase, useValue: { execute } },
    ],
  })
  TestBed.inject(SessionStore).set({ ...STAFF, permissions })
  const fixture = TestBed.createComponent(ArtistPromotionAction)
  fixture.componentRef.setInput('artist', value)
  fixture.detectChanges()
  return fixture
}

describe('ArtistPromotionAction', () => {
  beforeEach(() => {
    execute.mockReset()
    execute.mockResolvedValue(artist({ promotionEnabled: true }))
  })

  it('turns AI promotion on for an operator with artists:promotion', async () => {
    const fixture = render(artist(), ['artists:promotion'])
    const changed = vi.fn()
    fixture.componentInstance.changed.subscribe(changed)

    const button: HTMLButtonElement = fixture.nativeElement.querySelector('button')
    button.click()
    await fixture.whenStable()

    expect(execute).toHaveBeenCalledWith(expect.objectContaining({ promotionEnabled: false }))
    expect(changed).toHaveBeenCalled()
  })

  it('reports a failure to the page instead of throwing', async () => {
    execute.mockRejectedValue(new Error('409'))
    const fixture = render(artist(), ['artists:promotion'])
    const failed = vi.fn()
    fixture.componentInstance.failed.subscribe(failed)

    fixture.nativeElement.querySelector('button').click()
    await fixture.whenStable()

    expect(failed).toHaveBeenCalled()
  })

  it('shows nothing to an operator without the permission', () => {
    const fixture = render(artist(), ['artists:verify'])
    expect(fixture.nativeElement.querySelector('button')).toBeNull()
  })

  it('shows nothing on a deactivated account', () => {
    const fixture = render(artist({ deactivatedAt: new Date() }), ['artists:promotion'])
    expect(fixture.nativeElement.querySelector('button')).toBeNull()
  })
})
