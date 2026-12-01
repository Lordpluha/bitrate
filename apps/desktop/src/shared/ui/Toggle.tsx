import { cn } from '@bitrate/ui-react'

export type ToggleProps = {
  checked: boolean
  onChange: (checked: boolean) => void
  /** The id of the text naming the setting, for screen readers. */
  labelledBy: string
  describedBy?: string
  disabled?: boolean
}

/** The design's `Switch`: a track with a sliding knob, filled while on. */
export const Toggle = ({ checked, onChange, labelledBy, describedBy, disabled }: ToggleProps) => (
  <button
    aria-checked={checked}
    aria-describedby={describedBy}
    aria-labelledby={labelledBy}
    className={cn(
      'relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors disabled:opacity-50',
      'focus-visible:outline-2 focus-visible:outline-ring',
      checked ? 'bg-primary' : 'bg-muted',
    )}
    disabled={disabled}
    onClick={() => onChange(!checked)}
    role="switch"
    type="button"
  >
    <span
      aria-hidden="true"
      className={cn(
        'size-5 rounded-full bg-white shadow transition-transform',
        checked ? 'translate-x-[22px]' : 'translate-x-0.5',
      )}
    />
  </button>
)
