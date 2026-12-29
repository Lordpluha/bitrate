import { useEffect } from 'react'
import { markSupportChatUnavailable } from '../model/supportChatPanel'

/** Stands in for a chat that failed to load: shows nothing, the page works without it. */
export function SupportChatUnavailable() {
  useEffect(markSupportChatUnavailable, [])
  return null
}
