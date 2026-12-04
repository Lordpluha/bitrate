import type { Messages } from '../en'
import { plAuth } from './auth'
import { plCommon } from './common'
import { plListen } from './listen'
import { plPlayer } from './player'
import { plUpdates } from './updates'

export const pl: Messages = { ...plCommon, ...plAuth, ...plListen, ...plPlayer, ...plUpdates }
