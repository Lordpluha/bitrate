import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, describe, expect, it, jest } from '@jest/globals'
import type { ExecutionContext } from '@nestjs/common'
import { AcceptLanguageResolver, type I18nOptions, QueryResolver } from 'nestjs-i18n'
import { i18nOptions } from './i18n.config'

const ORIGINAL_NODE_ENV = process.env.NODE_ENV

async function loadOptionsWithNodeEnv(nodeEnv: string): Promise<I18nOptions> {
  process.env.NODE_ENV = nodeEnv
  let options: I18nOptions | undefined
  await jest.isolateModulesAsync(async () => {
    options = (await import('./i18n.config')).i18nOptions
  })
  if (!options) throw new Error('i18n.config did not load')
  return options
}

function httpContext(query: Record<string, unknown>): ExecutionContext {
  const request = { query, headers: {} }
  return {
    getType: () => 'http',
    switchToHttp: () => ({ getRequest: () => request }),
  } as unknown as ExecutionContext
}

describe('i18nOptions', () => {
  afterEach(() => {
    process.env.NODE_ENV = ORIGINAL_NODE_ENV
  })

  it('falls back to English', () => {
    expect(i18nOptions.fallbackLanguage).toBe('en')
  })

  it('loads dictionaries from the folder that holds the locale subfolders', () => {
    const path = i18nOptions.loaderOptions.path as string
    expect(path).toBe(join(__dirname))
    for (const locale of ['en', 'uk', 'pl']) {
      expect(existsSync(join(path, locale))).toBe(true)
    }
  })

  it('watches dictionaries outside production', async () => {
    const options = await loadOptionsWithNodeEnv('development')
    expect(options.loaderOptions.watch).toBe(true)
  })

  it('does not watch dictionaries in production', async () => {
    const options = await loadOptionsWithNodeEnv('production')
    expect(options.loaderOptions.watch).toBe(false)
  })

  it('resolves the Accept-Language header first, then the ?lang= query param', async () => {
    const resolvers = i18nOptions.resolvers ?? []
    expect(resolvers).toHaveLength(2)
    expect(resolvers[0]).toBe(AcceptLanguageResolver)

    const queryResolver = resolvers[1]
    expect(queryResolver).toBeInstanceOf(QueryResolver)
    const resolved = await (queryResolver as QueryResolver).resolve(httpContext({ lang: 'uk' }))
    expect(resolved).toBe('uk')
  })
})
