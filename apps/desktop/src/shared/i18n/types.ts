import type { en } from './messages/en/index'

/** A dictionary tree: nested sections ending in strings. */
export type MessageTree = { readonly [key: string]: string | MessageTree }

/** The same shape as English, with any string at each leaf — what UK and PL must match. */
export type Messages<T = typeof en> = {
  readonly [K in keyof T]: T[K] extends string ? string : Messages<T[K]>
}

type Join<TPrefix extends string, TKey extends string> = TPrefix extends ''
  ? TKey
  : `${TPrefix}.${TKey}`

type Keys<T, TPrefix extends string = ''> = {
  [K in keyof T & string]: T[K] extends string ? Join<TPrefix, K> : Keys<T[K], Join<TPrefix, K>>
}[keyof T & string]

/** Every translatable key, e.g. `auth.login.title`. */
export type MessageKey = Keys<typeof en>

/** `{name}`-style placeholders filled at translation time. */
export type MessageParams = Record<string, string | number>
