import type { SupportChatContract } from '@bitrate/support-core/client'
import { createRemoteComponent } from '@lordpluha/mfecp-react/host'
import { useState } from 'react'
import { createRoot } from 'react-dom/client'

const SupportChat = createRemoteComponent<SupportChatContract>({
  manifest: 'http://localhost:3011/mfecp/manifest.json',
  name: 'SupportChat',
})

/** What a web app does with the chat: renders it and opens it from a button of its own. */
function Host() {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button onClick={() => setOpen(true)} type="button">
        Contact support
      </button>
      <SupportChat
        apiBaseUrl="http://localhost:3111"
        audience="listener"
        errorFallback={<p>Chat unavailable</p>}
        locale="en"
        onOpenChange={(event) => setOpen(event.open)}
        open={open}
        owner="guest"
      />
    </>
  )
}

const root = document.getElementById('root')
if (root) createRoot(root).render(<Host />)
