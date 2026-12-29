'use client'

import type { SupportChatContract } from '@bitrate/support-core/client'
import { createRemoteComponent } from '@lordpluha/mfecp-react/host'

const origin = (
  process.env.NEXT_PUBLIC_SUPPORT_CHAT_URL || 'http://localhost:3011'
).replace(/\/$/, '')

/** The chat microfrontend (`apps/support-chat`), loaded in the browser from its own origin. */
export const RemoteSupportChat = createRemoteComponent<SupportChatContract>({
  manifest: `${origin}/mfecp/manifest.json`,
  name: 'SupportChat',
})
