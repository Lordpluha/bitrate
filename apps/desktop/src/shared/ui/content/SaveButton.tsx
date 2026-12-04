import { cn } from '@bitrate/ui-react'
import { Heart } from 'lucide-react'
import { useT } from '@/shared/i18n/useT'

export type SaveButtonProps = {
  saved: boolean
  onToggle: () => void
  pending?: boolean
}

/** The action bar's heart: saves an album or playlist to the library. */
export const SaveButton = ({ saved, onToggle, pending = false }: SaveButtonProps) => {
  const t = useT()
  const label = saved ? t('content.unsave') : t('content.save')

  return (
    <button
      aria-label={label}
      aria-pressed={saved}
      className={cn(
        'inline-flex size-10 items-center justify-center rounded-full transition-colors disabled:opacity-60',
        saved ? 'text-primary' : 'text-muted-foreground hover:text-foreground',
      )}
      disabled={pending}
      onClick={onToggle}
      title={label}
      type="button"
    >
      <Heart aria-hidden="true" className="size-[26px]" fill={saved ? 'currentColor' : 'none'} />
    </button>
  )
}
