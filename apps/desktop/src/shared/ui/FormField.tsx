import { Label } from '@bitrate/ui-react'
import { type ReactElement, cloneElement } from 'react'

export type FormFieldProps = {
  id: string
  label: string
  /** The validation message, shown under the control and announced with it. */
  error?: string
  /** The control; it receives `id`, `aria-invalid` and `aria-describedby`. */
  children: ReactElement<{ id?: string; 'aria-invalid'?: boolean; 'aria-describedby'?: string }>
}

/** The design's `Input` group: a label above the control and its error below, wired together. */
export const FormField = ({ id, label, error, children }: FormFieldProps) => {
  const errorId = `${id}-error`

  return (
    <div className="flex flex-col gap-1.5">
      <Label className="font-medium text-foreground text-sm" htmlFor={id}>
        {label}
      </Label>
      {cloneElement(children, {
        id,
        'aria-invalid': Boolean(error),
        'aria-describedby': error ? errorId : undefined,
      })}
      {error && (
        <p className="text-destructive text-xs" id={errorId}>
          {error}
        </p>
      )}
    </div>
  )
}
