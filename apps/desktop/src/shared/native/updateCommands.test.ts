import { invoke } from '@tauri-apps/api/core'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { checkForUpdate, downloadUpdate, getAppVersion, installUpdate } from './updateCommands'

vi.mock('@tauri-apps/api/core', () => ({ invoke: vi.fn() }))

const invokeMock = vi.mocked(invoke)

beforeEach(() => {
  invokeMock.mockReset()
})

describe('getAppVersion', () => {
  it('returns the version the shell reports', async () => {
    invokeMock.mockResolvedValue('3.2.0')

    await expect(getAppVersion()).resolves.toBe('3.2.0')
    expect(invokeMock).toHaveBeenCalledWith('app_version')
  })

  it('returns an empty version for an unexpected answer', async () => {
    invokeMock.mockResolvedValue(42)

    await expect(getAppVersion()).resolves.toBe('')
  })
})

describe('checkForUpdate', () => {
  it('returns the newer version on offer', async () => {
    invokeMock.mockResolvedValue('3.3.0')

    await expect(checkForUpdate()).resolves.toBe('3.3.0')
    expect(invokeMock).toHaveBeenCalledWith('check_for_update')
  })

  it('returns null when this version is the latest', async () => {
    invokeMock.mockResolvedValue(null)

    await expect(checkForUpdate()).resolves.toBeNull()
  })

  it('returns null for an unexpected answer', async () => {
    invokeMock.mockResolvedValue({ version: '3.3.0' })

    await expect(checkForUpdate()).resolves.toBeNull()
  })

  it('passes a native failure on to the caller', async () => {
    invokeMock.mockRejectedValue(new Error('offline'))

    await expect(checkForUpdate()).rejects.toThrow('offline')
  })
})

describe('downloadUpdate', () => {
  it('asks the shell to download the update and waits for it', async () => {
    invokeMock.mockRejectedValue(new Error('signature mismatch'))

    await expect(downloadUpdate()).rejects.toThrow('signature mismatch')
    expect(invokeMock).toHaveBeenCalledWith('download_update')
  })
})

describe('installUpdate', () => {
  it('asks the shell to install the update and waits for it', async () => {
    invokeMock.mockRejectedValue(new Error('not downloaded'))

    await expect(installUpdate()).rejects.toThrow('not downloaded')
    expect(invokeMock).toHaveBeenCalledWith('install_update')
  })
})
