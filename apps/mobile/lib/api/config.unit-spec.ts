type ConfigModule = typeof import('./config')

const ORIGINAL_API_URL = process.env.EXPO_PUBLIC_API_URL
const ORIGINAL_WEB_PLAYER_URL = process.env.EXPO_PUBLIC_WEB_PLAYER_URL

function loadConfig(): ConfigModule {
  const loaded: { config?: ConfigModule } = {}
  jest.isolateModules(() => {
    loaded.config = jest.requireActual<ConfigModule>('./config')
  })
  if (!loaded.config) throw new Error('config did not load')
  return loaded.config
}

describe('api config', () => {
  afterEach(() => {
    process.env.EXPO_PUBLIC_API_URL = ORIGINAL_API_URL
    process.env.EXPO_PUBLIC_WEB_PLAYER_URL = ORIGINAL_WEB_PLAYER_URL
  })

  it('exposes both origins without a trailing slash', () => {
    process.env.EXPO_PUBLIC_API_URL = 'https://api.test/'
    process.env.EXPO_PUBLIC_WEB_PLAYER_URL = 'https://player.test/'
    const config = loadConfig()
    expect(config.API_BASE_URL).toBe('https://api.test')
    expect(config.WEB_PLAYER_URL).toBe('https://player.test')
  })

  it('keeps an origin that has no trailing slash', () => {
    process.env.EXPO_PUBLIC_API_URL = 'https://api.test'
    expect(loadConfig().API_BASE_URL).toBe('https://api.test')
  })

  it('names the missing variable', () => {
    process.env.EXPO_PUBLIC_API_URL = ''
    expect(loadConfig).toThrow('EXPO_PUBLIC_API_URL is not set')
  })
})
