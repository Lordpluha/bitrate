import { cn } from '@bitrate/ui-react'
import { getOAuthUrl } from '@features/Auth/api/oauth'
import type { SocialProvider } from '@features/Auth/model/oauthProviders'
import { useI18n } from '@shared/i18n'
import { SoonBadge } from './SoonBadge'

type ProviderTileProps = {
  /** Whether the documents are accepted, so the provider may start a sign-in. */
  isUnlocked: boolean
  /** Explains that acceptance is required; called when the tile is used before it. */
  onLocked: () => void
  provider: SocialProvider
  restoreAccount: boolean
}

const TILE_CLASS =
  'flex h-10 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-lg border border-border text-xs leading-[1.25] font-semibold text-foreground transition-colors hover:bg-muted'

/**
 * A compact provider: a link once the documents are accepted, before that a button that only
 * explains why it cannot go on yet, and just its name with "Soon" when it is not built.
 */
export const ProviderTile = ({
  isUnlocked,
  onLocked,
  provider,
  restoreAccount,
}: ProviderTileProps) => {
  const { t } = useI18n()
  const continueLabel = t('auth.oauth.continueWith', {
    provider: provider.label,
  })

  if (!provider.activeProvider) {
    return (
      <span className={cn(TILE_CLASS, 'hover:bg-transparent')}>
        <span className="truncate">{provider.label}</span>
        <SoonBadge />
        <span className="sr-only">: {t('auth.oauth.notAvailable')}</span>
      </span>
    )
  }

  if (!isUnlocked) {
    return (
      <button
        aria-label={continueLabel}
        className={TILE_CLASS}
        onClick={onLocked}
        type="button"
      >
        {provider.label}
      </button>
    )
  }

  return (
    <a
      aria-label={continueLabel}
      className={TILE_CLASS}
      href={getOAuthUrl(provider.activeProvider, {
        acceptLegal: true,
        restoreAccount,
      })}
    >
      {provider.label}
    </a>
  )
}
