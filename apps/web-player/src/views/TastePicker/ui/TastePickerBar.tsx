import { Button } from '@bitrate/ui-react'
import { MAX_PICKED_ARTISTS, MAX_PICKED_GENRES } from '@entities/Taste'
import { useI18n } from '@/shared/i18n'

/** `onboarding`: after sign-up, skippable. `settings`: editing earlier picks. */
export type TastePickerMode = 'onboarding' | 'settings'

type TastePickerBarProps = {
  artists: number
  genres: number
  isSaving: boolean
  mode: TastePickerMode
  onCancel: () => void
  onSave: () => void
}

/** The sticky footer: how much is picked, and the way on. */
export const TastePickerBar = ({
  artists,
  genres,
  isSaving,
  mode,
  onCancel,
  onSave,
}: TastePickerBarProps) => {
  const { t } = useI18n()
  const saveLabel =
    mode === 'settings' ? t('picker.saveChanges') : t('picker.continue')

  return (
    <div className="sticky bottom-0 flex flex-wrap items-center justify-between gap-3 border-t border-border bg-background/95 px-6 py-4 backdrop-blur">
      <p aria-live="polite" className="text-sm text-muted-foreground">
        {t('picker.picked', {
          artists,
          genres,
          maxArtists: MAX_PICKED_ARTISTS,
          maxGenres: MAX_PICKED_GENRES,
        })}
      </p>
      <div className="flex gap-2">
        <Button disabled={isSaving} onClick={onCancel} variant="ghost">
          {mode === 'settings' ? t('picker.cancel') : t('picker.skip')}
        </Button>
        <Button disabled={isSaving} onClick={onSave} variant="primary">
          {isSaving ? t('picker.saving') : saveLabel}
        </Button>
      </div>
    </div>
  )
}
