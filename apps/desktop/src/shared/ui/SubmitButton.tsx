import { Button, Spinner } from '@bitrate/ui-react'
import type { ReactNode } from 'react'

export type SubmitButtonProps = {
  pending: boolean
  children: ReactNode
}

/** A form's full-width primary action; while the request runs it shows a spinner and holds. */
export const SubmitButton = ({ pending, children }: SubmitButtonProps) => (
  <Button
    aria-busy={pending}
    className="h-9 w-full rounded-md"
    disabled={pending}
    type="submit"
    variant="primary"
  >
    {pending && <Spinner aria-hidden="true" className="size-4" />}
    {children}
  </Button>
)
