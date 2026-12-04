import { ApiError } from '@/shared/api/ApiError'
import { useT } from '@/shared/i18n/useT'
import { FormAlert } from '@/shared/ui/FormAlert'

export type AuthFailureProps = {
  error: unknown
  /** What the API refusing the request means on this screen (wrong password, used email…). */
  rejectedTitle: string
  rejectedDescription: string
}

/** Statuses that mean the API answered and said no, as opposed to not answering at all. */
const isRejection = (error: unknown) =>
  error instanceof ApiError && error.status >= 400 && error.status < 500

/**
 * A sign-in form's failure: the screen's own explanation when the API refused the request,
 * and a connection message when it could not be reached, so an outage never reads as a typo.
 */
export const AuthFailure = ({ error, rejectedTitle, rejectedDescription }: AuthFailureProps) => {
  const t = useT()

  return isRejection(error) ? (
    <FormAlert description={rejectedDescription} title={rejectedTitle} />
  ) : (
    <FormAlert
      description={t('auth.unreachable.description')}
      title={t('auth.unreachable.title')}
    />
  )
}
