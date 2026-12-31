/** The API has no key-encryption key, so a re-encryption would publish clear files again. */
export class EncryptionKeyMissingError extends Error {
  constructor() {
    super('The API has no playback key-encryption key configured')
    this.name = 'EncryptionKeyMissingError'
  }
}
