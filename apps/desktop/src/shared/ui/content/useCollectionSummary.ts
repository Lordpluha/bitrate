import { useT } from '@/shared/i18n/useT'

type Measured = { duration?: number | null }

/** "9 songs, 36 min" for a list of tracks. */
export const useCollectionSummary = () => {
  const t = useT()

  return (tracks: readonly Measured[]) => {
    const minutes = Math.round(tracks.reduce((sum, { duration }) => sum + (duration ?? 0), 0) / 60)
    const songs =
      tracks.length === 1 ? t('content.oneSong') : t('content.songs', { count: tracks.length })
    return minutes > 0 ? `${songs}, ${t('content.minutes', { count: minutes })}` : songs
  }
}
