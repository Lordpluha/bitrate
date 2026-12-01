import { AccountMenu } from './AccountMenu'
import { Brand } from './Brand'
import { HistoryButtons } from './HistoryButtons'
import { NotificationsButton } from './NotificationsButton'
import { TopSearch } from './TopSearch'

/** The design's `Shell/Top Bar`: brand, history and search centred, account on the right. */
export const TopBar = () => (
  <header className="grid h-10 grid-cols-[1fr_auto_1fr] items-center px-1.5">
    <Brand />
    <div className="flex items-center gap-3">
      <HistoryButtons />
      <TopSearch />
      {/* Balances the history buttons so the search stays on the window's centre line. */}
      <div aria-hidden="true" className="w-[72px]" />
    </div>
    <div className="flex items-center justify-end gap-4">
      <NotificationsButton />
      <AccountMenu />
    </div>
  </header>
)
