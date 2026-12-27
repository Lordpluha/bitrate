'use client'

import { toast } from '@bitrate/ui-react'
import {
  useSaveTastePicker,
  useSkipTastePicker,
  useTastePicker,
} from '@entities/Taste'
import { ErrorState, StateMessage } from '@shared/ui'
import { Music } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useEffect } from 'react'
import { useI18n } from '@/shared/i18n'
import { ROUTES } from '@/shared/routes'
import { useTasteSelection } from '@/views/TastePicker/model/useTasteSelection'
import {
  TastePickerBar,
  type TastePickerMode,
} from '@/views/TastePicker/ui/TastePickerBar'
import { TastePickerChoices } from '@/views/TastePicker/ui/TastePickerChoices'
import { TastePickerSkeleton } from '@/views/TastePicker/ui/TastePickerSkeleton'

type TastePickerPageProps = { mode: TastePickerMode }

/**
 * The taste picker (docs/specs/recommendations.md, stage 2): full screen over the app, offered
 * once after sign-up and reopened from Settings. Artists follow the genres picked so far.
 */
export const TastePickerPage = ({ mode }: TastePickerPageProps) => {
  const { t } = useI18n()
  const router = useRouter()
  const selection = useTasteSelection()
  const { adoptEarlierPicks, genreIds } = selection
  const save = useSaveTastePicker()
  const skip = useSkipTastePicker()
  const exit = mode === 'settings' ? ROUTES.settings : ROUTES.main
  const picker = useTastePicker({ genres: selection.genreSlugs })

  useEffect(() => {
    if (picker.data) adoptEarlierPicks(picker.data)
  }, [adoptEarlierPicks, picker.data])

  const onSave = () =>
    save.mutate(
      { artistIds: selection.artistIds, genreIds },
      {
        onError: () => toast.error(t('picker.saveFailed')),
        onSuccess: () => router.push(exit),
      },
    )
  const onCancel = () => {
    if (mode === 'settings') return router.push(exit)
    skip.mutate(undefined, { onSettled: () => router.push(exit) })
  }

  return (
    <div className="fixed inset-0 z-[150] flex flex-col overflow-y-auto bg-background">
      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-8 px-6 py-10">
        <header className="flex flex-col gap-2">
          <h1 className="text-3xl font-bold text-foreground">
            {t('picker.title')}
          </h1>
          <p className="text-muted-foreground">{t('picker.subtitle')}</p>
        </header>
        {picker.isPending ? (
          <TastePickerSkeleton label={t('picker.loading')} />
        ) : picker.isError && !picker.data ? (
          <ErrorState
            description={t('picker.failed')}
            onRetry={() => void picker.refetch()}
          />
        ) : picker.data.genres.length === 0 ? (
          <StateMessage
            icon={Music}
            primary={{ href: exit, label: t('picker.continue') }}
            title={t('picker.empty')}
          />
        ) : (
          <TastePickerChoices
            artistIds={selection.artistIds}
            genreIds={genreIds}
            isArtistLimitReached={selection.isArtistLimitReached}
            isArtistsUpdating={picker.isPlaceholderData}
            isGenreLimitReached={selection.isGenreLimitReached}
            onToggleArtist={selection.toggleArtist}
            onToggleGenre={selection.toggleGenre}
            picker={picker.data}
          />
        )}
      </main>
      <TastePickerBar
        artists={selection.artistIds.length}
        genres={genreIds.length}
        isSaving={save.isPending || skip.isPending}
        mode={mode}
        onCancel={onCancel}
        onSave={onSave}
      />
    </div>
  )
}
