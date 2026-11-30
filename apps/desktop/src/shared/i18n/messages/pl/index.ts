import type { Messages } from '../../types'
import { auth } from './auth'
import { common } from './common'
import { content } from './content'
import { shell } from './shell'

export const pl: Messages = {
  auth,
  common,
  content,
  shell,
}
