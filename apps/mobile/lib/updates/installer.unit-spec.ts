import { canUpdate, checkForUpdate, downloadUpdate, installUpdate } from './installer'

describe('installer outside Android', () => {
  it('does not offer in-app updates', async () => {
    expect(canUpdate).toBe(false)
    await expect(checkForUpdate()).resolves.toBeNull()
  })

  it('refuses to download or install a package', async () => {
    const onProgress = jest.fn()
    await expect(downloadUpdate('https://example.test/bitrate.apk', onProgress)).rejects.toThrow(
      'In-app updates are Android-only',
    )
    await expect(installUpdate('content://update')).rejects.toThrow('In-app updates are Android-only')
    expect(onProgress).not.toHaveBeenCalled()
  })
})
