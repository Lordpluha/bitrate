import { CircleAlert } from 'lucide-react'
import { useT } from '@/shared/i18n/useT'
import { StateMessage } from './StateMessage'

export type ErrorStateProps = {
  onRetry?: () => void
  className?: string
}

/** A screen or block that failed to load: the design's copy, never the raw exception. */
export const ErrorState = ({ onRetry, className }: ErrorStateProps) => {
  const t = useT()

  return (
    <StateMessage
      action={onRetry ? { label: t('common.retry'), onClick: onRetry } : undefined}
      className={className}
      description={t('common.states.errorDescription')}
      icon={CircleAlert}
      title={t('common.states.errorTitle')}
    />
  )
}
