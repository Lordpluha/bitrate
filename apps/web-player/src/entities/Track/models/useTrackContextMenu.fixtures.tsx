import { useTrackContextMenu } from './useTrackContextMenu'

export interface ContextMenuHarnessProps {
  readonly action?: () => void
  readonly itemCount?: number
  readonly onClose: () => void
}

export const ContextMenuHarness = ({
  action = () => undefined,
  itemCount = 3,
  onClose,
}: ContextMenuHarnessProps) => {
  const { handleMenuKeyDown, menuRef, runAction } = useTrackContextMenu(onClose)

  return (
    <div onKeyDown={handleMenuKeyDown} ref={menuRef} role="menu" tabIndex={-1}>
      {Array.from({ length: itemCount }, (_, index) => `Item ${index}`).map(
        (label) => (
          <button
            key={label}
            onClick={() => runAction(action)}
            role="menuitem"
            type="button"
          >
            {label}
          </button>
        ),
      )}
    </div>
  )
}
