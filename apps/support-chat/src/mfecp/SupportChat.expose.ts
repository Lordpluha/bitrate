import type { SupportChatContract } from '@bitrate/support-core/client'
import { exposeReact } from '@lordpluha/mfecp-react/remote'
import { SupportChat } from './SupportChat'

export default exposeReact<SupportChatContract>(SupportChat, {
  name: 'SupportChat',
  events: { openChange: true },
})
