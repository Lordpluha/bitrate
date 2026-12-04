/** Makes a literal path safe in Stryker's `mutate`, where `[id]` would be a character class. */
export const escapeGlob = (path) => path.replaceAll('[', '[[]')
