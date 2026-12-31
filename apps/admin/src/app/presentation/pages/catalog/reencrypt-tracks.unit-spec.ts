import { provideZonelessChangeDetection } from '@angular/core'
import { type ComponentFixture, TestBed } from '@angular/core/testing'
import { EncryptionKeyMissingError, TrackReencryptionRepository } from '@domain/track'
import { StubTrackReencryptionRepository } from '@testing/track'
import { provideTestTransloco } from '@testing/transloco'
import { beforeEach, describe, expect, it } from 'vitest'
import { ReencryptTracks } from './reencrypt-tracks'

const dialog = () => document.body.querySelector('[data-slot="dialog-content"]')

const button = (root: Element | null, label: string) =>
  [...(root?.querySelectorAll('button') ?? [])].find((item) => item.textContent?.includes(label))

describe('ReencryptTracks', () => {
  let repository: StubTrackReencryptionRepository
  let fixture: ComponentFixture<ReencryptTracks>

  const host = () => fixture.nativeElement as HTMLElement

  const render = async () => {
    fixture = TestBed.createComponent(ReencryptTracks)
    await fixture.whenStable()
  }

  const queueBatch = async () => {
    button(host(), 'Encrypt old tracks')?.click()
    await fixture.whenStable()
    button(dialog(), 'Queue')?.click()
    await fixture.whenStable()
  }

  beforeEach(() => {
    repository = new StubTrackReencryptionRepository()
    repository.countRemainingMock.mockResolvedValue(140)
    TestBed.resetTestingModule()
    TestBed.configureTestingModule({
      providers: [
        ...provideTestTransloco(),
        provideZonelessChangeDetection(),
        { provide: TrackReencryptionRepository, useValue: repository },
      ],
    })
  })

  it('shows nothing when every published track is encrypted', async () => {
    repository.countRemainingMock.mockResolvedValue(0)
    await render()

    expect(host().textContent?.trim()).toBe('')
  })

  it('asks before queueing, naming the count and the batch', async () => {
    await render()
    button(host(), 'Encrypt old tracks (140)')?.click()
    await fixture.whenStable()

    expect(dialog()?.textContent).toContain('140 published tracks are still unencrypted.')
    expect(button(dialog(), 'Queue 25 tracks')).toBeDefined()
    expect(repository.queueBatchMock).not.toHaveBeenCalled()
  })

  it('never offers more tracks than are left', async () => {
    repository.countRemainingMock.mockResolvedValue(1)
    await render()
    button(host(), 'Encrypt old tracks')?.click()
    await fixture.whenStable()

    expect(button(dialog(), 'Queue 1 track')).toBeDefined()
  })

  it('queues nothing when the operator cancels', async () => {
    await render()
    button(host(), 'Encrypt old tracks')?.click()
    await fixture.whenStable()
    button(dialog(), 'Cancel')?.click()
    await fixture.whenStable()

    expect(repository.queueBatchMock).not.toHaveBeenCalled()
  })

  it('reports what was queued and skipped, and the new count', async () => {
    repository.queueBatchMock.mockResolvedValue({ queued: 25, skipped: 3, remaining: 138 })
    await render()
    await queueBatch()

    expect(repository.queueBatchMock).toHaveBeenCalledWith(25)
    const status = host().querySelector('[role="status"]')?.textContent
    expect(status).toContain('25 tracks queued for encryption.')
    expect(status).toContain('3 skipped')
    expect(button(host(), 'Encrypt old tracks (138)')).toBeDefined()
  })

  it('says the encryption key is missing instead of a generic failure', async () => {
    repository.queueBatchMock.mockRejectedValue(new EncryptionKeyMissingError())
    await render()
    await queueBatch()

    expect(host().querySelector('[role="alert"]')?.textContent).toContain('no encryption key')
  })

  it('reports any other failure', async () => {
    repository.queueBatchMock.mockRejectedValue(new Error('network'))
    await render()
    await queueBatch()

    expect(host().querySelector('[role="alert"]')?.textContent).toContain('Couldn’t queue')
  })

  it('offers to count again after a failed count', async () => {
    repository.countRemainingMock.mockRejectedValueOnce(new Error('network'))
    await render()
    expect(host().textContent).toContain('Couldn’t count')

    button(host(), 'Try again')?.click()
    await fixture.whenStable()

    expect(button(host(), 'Encrypt old tracks (140)')).toBeDefined()
    expect(host().textContent).not.toContain('Couldn’t count')
  })
})
