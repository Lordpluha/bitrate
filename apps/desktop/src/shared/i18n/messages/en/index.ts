import { auth } from './auth'
import { common } from './common'
import { shell } from './shell'

/** English: the source language. Every other dictionary has exactly this shape. */
export const en = {
  auth,
  common,
  shell,
} as const
