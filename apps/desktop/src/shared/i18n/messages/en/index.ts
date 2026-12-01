import { auth } from './auth'
import { common } from './common'
import { content } from './content'
import { library } from './library'
import { search } from './search'
import { shell } from './shell'
import { social } from './social'

/** English: the source language. Every other dictionary has exactly this shape. */
export const en = {
  auth,
  common,
  content,
  library,
  search,
  shell,
  social,
} as const
