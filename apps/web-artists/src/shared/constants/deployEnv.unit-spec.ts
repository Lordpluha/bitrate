import { describe, expect, it } from 'vitest'
import { assertDeployEnv } from '../../../env.schema'

const environment = {
  VITE_API_URL: 'https://api.example.com',
  VITE_PLAYER_URL: 'https://example.com',
}
const withChat = (url?: string) => () =>
  assertDeployEnv({
    environment: {
      ...environment,
      VITE_SUPPORT_CHAT_ENABLED: 'true',
      VITE_SUPPORT_CHAT_URL: url,
    },
  })

describe('assertDeployEnv support chat address', () => {
  it('is not needed while the chat is off', () => {
    expect(() => assertDeployEnv({ environment })).not.toThrow()
    expect(() =>
      assertDeployEnv({
        environment: { ...environment, VITE_SUPPORT_CHAT_ENABLED: 'false' },
      }),
    ).not.toThrow()
  })

  it.each([
    [undefined, 'VITE_SUPPORT_CHAT_URL is required'],
    ['', 'VITE_SUPPORT_CHAT_URL is required'],
    ['http://support.example.com', 'VITE_SUPPORT_CHAT_URL must use HTTPS'],
    ['https://localhost:3011', 'VITE_SUPPORT_CHAT_URL cannot point to a local'],
    ['https://support.example.com/chat', 'VITE_SUPPORT_CHAT_URL must be an'],
  ])('refuses %s once the chat is on', (url, message) => {
    expect(withChat(url)).toThrow(message)
  })

  it('accepts a public HTTPS origin', () => {
    expect(withChat('https://support.example.com')).not.toThrow()
  })
})
