import { cn, Spinner } from '@bitrate/ui-react'
import { useT } from '@/shared/i18n/useT'

export type LoadingStateProps = {
  className?: string
}

/** A block whose data is on its way; screens with a known layout draw skeletons instead. */
export const LoadingState = ({ className }: LoadingStateProps) => {
  const t = useT()

  return (
    <div
      aria-busy="true"
      className={cn('flex min-h-80 items-center justify-center text-muted-foreground', className)}
      role="status"
    >
      <Spinner aria-hidden="true" className="size-6" />
      <span className="sr-only">{t('common.loading')}</span>
    </div>
  )
}
