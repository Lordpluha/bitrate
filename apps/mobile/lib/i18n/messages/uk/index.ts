import type { Messages } from '../en'
import { ukAuth } from './auth'
import { ukCommon } from './common'
import { ukListen } from './listen'
import { ukPlayer } from './player'
import { ukUpdates } from './updates'

export const uk: Messages = { ...ukCommon, ...ukAuth, ...ukListen, ...ukPlayer, ...ukUpdates }
