import { en } from './messages/en/index'
import type { MessageKey, MessageTree } from './types'

/** Whether a string names a message in the source dictionary — a translation key at runtime. */
export const isMessageKey = (value: string): value is MessageKey => {
  let node: string | MessageTree | undefined = en
  for (const part of value.split('.')) {
    if (typeof node !== 'object') return false
    node = node[part]
  }
  return typeof node === 'string'
}
