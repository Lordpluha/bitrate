import type { MessageKey, MessageParams, MessageTree } from './types'

const lookup = (tree: MessageTree, key: string): string | undefined => {
  let node: string | MessageTree | undefined = tree
  for (const part of key.split('.')) {
    if (typeof node !== 'object') return undefined
    node = node[part]
  }
  return typeof node === 'string' ? node : undefined
}

/**
 * The message for `key` in `messages`, with `{param}` placeholders filled. A key missing from
 * the language falls back to English, and a key missing everywhere shows itself, so a gap is
 * visible rather than blank.
 */
export const translate = (
  messages: MessageTree,
  fallback: MessageTree,
  key: MessageKey,
  params?: MessageParams,
): string => {
  const template = lookup(messages, key) ?? lookup(fallback, key) ?? key
  if (!params) return template
  return template.replace(/\{(\w+)\}/g, (match, name: string) =>
    name in params ? String(params[name]) : match,
  )
}
