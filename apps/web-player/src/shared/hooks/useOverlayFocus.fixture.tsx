import { useOverlayFocus } from './useOverlayFocus'

/** Props of {@link OverlayHarness}. */
export type OverlayHarnessProps = {
  isOpen: boolean
  onClose: () => void
  /** Number of buttons inside the overlay. */
  buttons: number
}

/** A minimal modal that uses {@link useOverlayFocus}; stays mounted while closed. */
export const OverlayHarness = ({
  isOpen,
  onClose,
  buttons,
}: OverlayHarnessProps) => {
  const overlayRef = useOverlayFocus<HTMLDivElement>({ isOpen, onClose })

  return (
    <div data-testid="overlay" ref={overlayRef} tabIndex={-1}>
      {Array.from({ length: buttons }, (_, index) => `button ${index}`).map(
        (label) => (
          <button key={label} type="button">
            {label}
          </button>
        ),
      )}
    </div>
  )
}
