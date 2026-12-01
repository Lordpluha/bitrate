import { auth } from './auth'
import { common } from './common'
import { content } from './content'
import { search } from './search'
import { shell } from './shell'

/** English: the source language. Every other dictionary has exactly this shape. */
export const en = {
  auth,
  common,
  content,
  search,
  shell,
} as const
