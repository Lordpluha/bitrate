import { Button, cn, Spinner } from '@bitrate/ui-react'
import type { ReactNode } from 'react'

export type SubmitButtonProps = {
  pending: boolean
  children: ReactNode
  /** Overrides the full width of the auth forms, e.g. for an inline Create button. */
  className?: string
}

/** A form's primary action; while the request runs it shows a spinner and holds. */
export const SubmitButton = ({ pending, children, className }: SubmitButtonProps) => (
  <Button
    aria-busy={pending}
    className={cn('h-9 w-full rounded-md', className)}
    disabled={pending}
    type="submit"
    variant="primary"
  >
    {pending && <Spinner aria-hidden="true" className="size-4" />}
    {children}
  </Button>
)
