import { useNavigate } from '@tanstack/react-router'
import { TriangleAlert } from 'lucide-react'
import { ROUTES } from '@/shared/config/routes'
import { useT } from '@/shared/i18n/useT'
import { StateMessage } from './StateMessage'

export type FailureStateProps = {
  title: string
  description: string
  onRetry: () => void
  /** Leave out "Back to home" where the screen already is home. */
  homeLink?: boolean
}

/** The design's screen-level error: red icon, its own wording, Try again and Back to home. */
export const FailureState = ({
  title,
  description,
  onRetry,
  homeLink = true,
}: FailureStateProps) => {
  const t = useT()
  const navigate = useNavigate()

  return (
    <StateMessage
      action={{ label: t('common.retry'), onClick: onRetry }}
      className="h-full"
      description={description}
      icon={TriangleAlert}
      secondaryAction={
        homeLink
          ? { label: t('common.goHome'), onClick: () => void navigate({ href: ROUTES.home }) }
          : undefined
      }
      title={title}
      tone="danger"
    />
  )
}
