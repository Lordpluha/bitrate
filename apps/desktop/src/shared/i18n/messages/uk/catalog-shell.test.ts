import { describe, expect, it } from 'vitest'
import type { MessageTree } from '../../types'
import { search as enSearch } from '../en/search'
import { settings as enSettings } from '../en/settings'
import { shell as enShell } from '../en/shell'
import { social as enSocial } from '../en/social'
import { updates as enUpdates } from '../en/updates'
import { search } from './search'
import { settings } from './settings'
import { shell } from './shell'
import { social } from './social'
import { updates } from './updates'

/** Every leaf path of a dictionary tree, e.g. `nav.home`. */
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
  ['search', enSearch, search],
  ['settings', enSettings, settings],
  ['shell', enShell, shell],
  ['social', enSocial, social],
  ['updates', enUpdates, updates],
]

describe('Ukrainian messages', () => {
  it.each(sections)('translate every English key of %s', (_name, english, ukrainian) => {
    const missing = leafPaths(english).filter((path) => {
      const text = lookup(ukrainian, path)
      return typeof text !== 'string' || text.trim() === ''
    })
    expect(missing).toEqual([])
  })

  it.each(sections)('add no keys English lacks in %s', (_name, english, ukrainian) => {
    const extra = leafPaths(ukrainian).filter((path) => lookup(english, path) === undefined)
    expect(extra).toEqual([])
  })
})
