import { auth } from './auth'
import { common } from './common'
import { content } from './content'
import { library } from './library'
import { search } from './search'
import { settings } from './settings'
import { shell } from './shell'
import { social } from './social'
import { updates } from './updates'

/** English: the source language. Every other dictionary has exactly this shape. */
export const en = {
  auth,
  common,
  content,
  library,
  search,
  settings,
  shell,
  social,
  updates,
} as const
