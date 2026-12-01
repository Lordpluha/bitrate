import { Button, toast } from '@bitrate/ui-react'
import { useState } from 'react'
import { useClearHistory } from '@/entities/history/api/useClearHistory'
import { useT } from '@/shared/i18n/useT'

/**
 * `Clear listening history`. Clearing cannot be undone, so the first press only asks; the
 * history is deleted on the explicit second one.
 */
export const ClearHistoryButton = () => {
  const t = useT()
  const [confirming, setConfirming] = useState(false)
  const clear = useClearHistory()

  if (!confirming) {
    return (
      <Button onClick={() => setConfirming(true)} size="sm" variant="ghost">
        {t('library.recents.clear')}
      </Button>
    )
  }

  return (
    <fieldset className="flex items-center gap-2">
      <legend className="float-left mr-1 text-foreground text-sm">
        {t('library.recents.clearConfirm')}
      </legend>
      <Button
        disabled={clear.isPending}
        onClick={() =>
          clear.mutate(undefined, {
            onSuccess: () => {
              setConfirming(false)
              toast.success(t('library.recents.cleared'))
            },
          })
        }
        size="sm"
        variant="destructive"
      >
        {t('library.recents.clearYes')}
      </Button>
      <Button onClick={() => setConfirming(false)} size="sm" variant="ghost">
        {t('common.cancel')}
      </Button>
    </fieldset>
  )
}
