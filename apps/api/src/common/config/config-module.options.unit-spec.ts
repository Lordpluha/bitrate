import { describe, expect, it } from '@jest/globals'
import { appConfigModuleOptions } from './config-module.options'
import { appConfigs } from './index'

describe('appConfigModuleOptions', () => {
  it('makes the config available to every module', () => {
    expect(appConfigModuleOptions.isGlobal).toBe(true)
  })

  it('reads the local .env file first', () => {
    expect(appConfigModuleOptions.envFilePath).toEqual(
      expect.arrayContaining(['.env', '.env.local']),
    )
    expect(appConfigModuleOptions.envFilePath?.[0]).toBe('.env')
  })

  it('loads every app config namespace', () => {
    expect(appConfigModuleOptions.load).toBe(appConfigs)
  })

  it('refuses to start with an environment the schema rejects', () => {
    const { validate } = appConfigModuleOptions

    expect(validate).toBeDefined()
    expect(() => validate?.({})).toThrow()
  })
})
