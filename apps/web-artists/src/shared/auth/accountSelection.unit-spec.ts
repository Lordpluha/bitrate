import { afterEach, describe, expect, it, vi } from 'vitest'

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  localStorage.clear()
})

/** A fresh module, so each spec starts with no bound artist. */
async function loadSelection() {
  vi.resetModules()
  return import('./accountSelection')
}

describe('artist request binding', () => {
  it('starts unbound and returns the artist bound in the browser', async () => {
    const { bindArtistRequests, selectedRequestArtist } = await loadSelection()
    expect(selectedRequestArtist()).toBeNull()

    bindArtistRequests('artist-1')
    expect(selectedRequestArtist()).toBe('artist-1')

    bindArtistRequests(null)
    expect(selectedRequestArtist()).toBeNull()
  })

  it('ignores binding outside the browser', async () => {
    const { bindArtistRequests, selectedRequestArtist } = await loadSelection()
    vi.stubGlobal('window', undefined)
    bindArtistRequests('artist-1')
    vi.unstubAllGlobals()

    expect(selectedRequestArtist()).toBeNull()
  })

  it('reports no artist outside the browser', async () => {
    const { bindArtistRequests, selectedRequestArtist } = await loadSelection()
    bindArtistRequests('artist-1')
    vi.stubGlobal('window', undefined)

    expect(selectedRequestArtist()).toBeNull()
  })
})

interface StoredEvent {
  kind?: string
  nonce?: unknown
}

class FakeChannel {
  static instances: FakeChannel[] = []
  readonly messages: unknown[] = []
  closed = false
  constructor(readonly name: string) {
    FakeChannel.instances.push(this)
  }
  postMessage(message: unknown) {
    this.messages.push(message)
  }
  close() {
    this.closed = true
  }
}

function installChannel() {
  FakeChannel.instances = []
  vi.stubGlobal('BroadcastChannel', FakeChannel)
}

describe('notifyArtistSessionChange', () => {
  it('stores a unique change event for other tabs', async () => {
    const { ARTIST_SESSION_EVENT, notifyArtistSessionChange } =
      await loadSelection()
    installChannel()
    notifyArtistSessionChange('signed-out')

    const stored: StoredEvent = JSON.parse(
      localStorage.getItem(ARTIST_SESSION_EVENT) ?? '{}',
    )
    expect(stored).toEqual({ kind: 'signed-out', nonce: expect.any(String) })
    expect(String(stored.nonce)).not.toBe('')
  })

  it('broadcasts the change and closes the channel', async () => {
    const { ARTIST_SESSION_EVENT, notifyArtistSessionChange } =
      await loadSelection()
    installChannel()
    notifyArtistSessionChange('changed')

    expect(FakeChannel.instances).toHaveLength(1)
    const [channel] = FakeChannel.instances
    expect(channel?.name).toBe(ARTIST_SESSION_EVENT)
    expect(channel?.messages).toEqual([{ kind: 'changed' }])
    expect(channel?.closed).toBe(true)
  })

  it('still broadcasts when storage is restricted', async () => {
    const { notifyArtistSessionChange } = await loadSelection()
    installChannel()
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('denied')
    })

    expect(() => notifyArtistSessionChange('changed')).not.toThrow()
    expect(FakeChannel.instances[0]?.messages).toEqual([{ kind: 'changed' }])
  })

  it('still stores the event where channels are unavailable', async () => {
    const { ARTIST_SESSION_EVENT, notifyArtistSessionChange } =
      await loadSelection()
    vi.stubGlobal('BroadcastChannel', undefined)

    expect(() => notifyArtistSessionChange('changed')).not.toThrow()
    expect(localStorage.getItem(ARTIST_SESSION_EVENT)).toContain('changed')
  })
})
