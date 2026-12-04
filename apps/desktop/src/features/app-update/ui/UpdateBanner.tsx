import { Button } from '@bitrate/ui-react'
import { useT } from '@/shared/i18n/useT'
import { useBackgroundUpdateChecks } from '../model/useBackgroundUpdateChecks'
import { useUpdateStore } from '../model/useUpdateStore'
import { useUpdateText } from '../model/useUpdateText'
import { UpdateAction } from './UpdateAction'

const RELEASES_URL = 'https://github.com/Lordpluha/bitrate/releases/tag/v'

/**
 * A card over every screen, login included, while a newer version is on offer. "Later" hides it
 * until the next version; Settings can bring it back.
 */
export const UpdateBanner = () => {
  const t = useT()
  const text = useUpdateText()
  const { status, version, progress, dismissed, dismiss } = useUpdateStore()
  useBackgroundUpdateChecks()

  if (!version || dismissed || status === 'checking' || status === 'check-failed') return null
  const working = status === 'downloading' || status === 'installing'

  return (
    <aside
      aria-labelledby="update-title"
      className="fixed right-6 bottom-32 z-50 flex w-[340px] flex-col gap-3 rounded-2xl border border-border bg-card p-5 shadow-xl"
    >
      <h2 className="font-display font-semibold text-foreground" id="update-title">
        {t('updates.title', { version })}
      </h2>
      <p aria-live="polite" className="text-muted-foreground text-sm">
        {text}
      </p>
      {status === 'downloading' && (
        <progress
          aria-labelledby="update-title"
          className="h-1.5 w-full appearance-none overflow-hidden rounded-full [&::-webkit-progress-bar]:bg-muted [&::-webkit-progress-value]:bg-primary"
          max={100}
          value={progress ?? undefined}
        />
      )}
      {!working && (
        <div className="flex items-center gap-2">
          <UpdateAction />
          <Button onClick={dismiss} size="sm" variant="ghost">
            {t('updates.later')}
          </Button>
          <a
            className="ml-auto text-accent text-xs hover:underline"
            href={`${RELEASES_URL}${version}`}
            rel="noreferrer"
            target="_blank"
          >
            {t('updates.whatsNew')}
          </a>
        </div>
      )}
    </aside>
  )
}
