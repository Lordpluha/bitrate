import { describe, expect, it } from 'vitest'
import type { MessageTree } from '../../types'
import { auth as enAuth } from '../en/auth'
import { common as enCommon } from '../en/common'
import { content as enContent } from '../en/content'
import { library as enLibrary } from '../en/library'
import { search as enSearch } from '../en/search'
import { settings as enSettings } from '../en/settings'
import { auth } from './auth'
import { common } from './common'
import { content } from './content'
import { library } from './library'
import { search } from './search'
import { settings } from './settings'

/** Every leaf path of a dictionary tree, e.g. `login.title`. */
const leafPaths = (tree: MessageTree, prefix = ''): string[] =>
  Object.entries(tree).flatMap(([key, value]) => {
    const path = prefix ? `${prefix}.${key}` : key
    return typeof value === 'string' ? [path] : leafPaths(value, path)
  })

const lookup = (tree: MessageTree, path: string): string | MessageTree | undefined =>
  path
    .split('.')
    .reduce<string | MessageTree | undefined>(
      (node, key) => (node === undefined || typeof node === 'string' ? undefined : node[key]),
      tree,
    )

const sections: ReadonlyArray<readonly [string, MessageTree, MessageTree]> = [
  ['auth', enAuth, auth],
  ['common', enCommon, common],
  ['content', enContent, content],
  ['library', enLibrary, library],
  ['search', enSearch, search],
  ['settings', enSettings, settings],
]

describe('Polish messages', () => {
  it.each(sections)('translate every English key of %s', (_name, english, polish) => {
    const missing = leafPaths(english).filter((path) => {
      const text = lookup(polish, path)
      return typeof text !== 'string' || text.trim() === ''
    })
    expect(missing).toEqual([])
  })

  it.each(sections)('add no keys English lacks in %s', (_name, english, polish) => {
    const extra = leafPaths(polish).filter((path) => lookup(english, path) === undefined)
    expect(extra).toEqual([])
  })
})
