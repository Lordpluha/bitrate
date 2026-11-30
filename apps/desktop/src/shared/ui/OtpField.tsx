import { cn } from '@bitrate/ui-react'
import { type ChangeEvent, type Ref, useState } from 'react'

/** Digits in a one-time code. */
export const OTP_LENGTH = 6

export type OtpFieldProps = {
  id?: string
  value: string
  onChange: (value: string) => void
  invalid?: boolean
  'aria-describedby'?: string
  ref?: Ref<HTMLInputElement>
}

const SLOTS = ['d1', 'd2', 'd3', 'd4', 'd5', 'd6'] as const

/**
 * The design's `Form/OTP`: six boxes in two groups. One real input sits over them, so typing,
 * pasting a whole code, the OS's one-time-code autofill and screen readers all just work.
 */
export const OtpField = ({ id, value, onChange, invalid = false, ref, ...aria }: OtpFieldProps) => {
  const [focused, setFocused] = useState(false)
  const active = Math.min(value.length, OTP_LENGTH - 1)

  return (
    <div className="relative flex w-fit items-center gap-2">
      {SLOTS.map((slot, index) => (
        <div className="flex items-center gap-2" key={slot}>
          {index === OTP_LENGTH / 2 && <span aria-hidden="true" className="h-px w-2 bg-border" />}
          <span
            aria-hidden="true"
            className={cn(
              'flex size-11 items-center justify-center rounded-lg border bg-background font-display font-semibold text-foreground text-xl',
              invalid ? 'border-destructive' : 'border-input',
              focused && index === active && 'border-primary ring-2 ring-primary/30',
            )}
          >
            {value[index] ?? ''}
          </span>
        </div>
      ))}
      <input
        aria-describedby={aria['aria-describedby']}
        aria-invalid={invalid}
        autoComplete="one-time-code"
        className="absolute inset-0 cursor-text opacity-0"
        id={id}
        inputMode="numeric"
        maxLength={OTP_LENGTH}
        onBlur={() => setFocused(false)}
        onChange={(event: ChangeEvent<HTMLInputElement>) =>
          onChange(event.target.value.replace(/\D/g, '').slice(0, OTP_LENGTH))
        }
        onFocus={() => setFocused(true)}
        ref={ref}
        value={value}
      />
    </div>
  )
}
