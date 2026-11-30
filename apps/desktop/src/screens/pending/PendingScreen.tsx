import { Construction } from 'lucide-react'
import { StateMessage } from '@/shared/ui/StateMessage'

/** Stands in for a screen still being built on this branch; removed once every screen exists. */
export const PendingScreen = () => (
  <div className="flex h-full items-center justify-center p-6">
    <StateMessage icon={Construction} title="Coming soon" />
  </div>
)
