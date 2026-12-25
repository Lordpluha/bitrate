class StubAudio {
  preload = 'none'
}

type WebAudio = () => HTMLAudioElement

const OriginalAudio = Object.getOwnPropertyDescriptor(globalThis, 'Audio')
let constructed = 0

function loadWebAudio(): WebAudio {
  const loaded: { webAudio?: WebAudio } = {}
  jest.isolateModules(() => {
    loaded.webAudio = jest.requireActual<typeof import('./web-audio')>('./web-audio').webAudio
  })
  if (!loaded.webAudio) throw new Error('web-audio did not load')
  return loaded.webAudio
}

describe('webAudio', () => {
  beforeEach(() => {
    constructed = 0
    const CountingAudio = class extends StubAudio {
      constructor() {
        super()
        constructed++
      }
    }
    Object.defineProperty(globalThis, 'Audio', { value: CountingAudio, configurable: true, writable: true })
  })

  afterEach(() => {
    if (OriginalAudio) Object.defineProperty(globalThis, 'Audio', OriginalAudio)
    else Reflect.deleteProperty(globalThis, 'Audio')
  })

  it('creates an audio element that preloads its source', () => {
    const element = loadWebAudio()()
    expect(element).toBeInstanceOf(StubAudio)
    expect(element.preload).toBe('auto')
  })

  it('returns the same element on every call', () => {
    const webAudio = loadWebAudio()
    const first = webAudio()
    expect(webAudio()).toBe(first)
    expect(constructed).toBe(1)
  })
})
