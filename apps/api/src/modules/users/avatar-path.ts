import type { PublicImageFolder } from '@infra/storage/public-images'

/** Where avatars live in storage; the first part of their public `/static/...` URL. */
export const AVATAR_FOLDER = 'users/avatars' satisfies PublicImageFolder

/** The URL prefix of avatars this API stored; anything else is not ours to delete. */
export const AVATAR_PATH_PREFIX = `/static/${AVATAR_FOLDER}/`

/** The stored file name behind an avatar URL, or null when the file is not ours. */
export const storedAvatarName = (avatar: string | null | undefined): string | null =>
  avatar?.startsWith(AVATAR_PATH_PREFIX) ? avatar.slice(AVATAR_PATH_PREFIX.length) : null
