import type { RecommendationReason } from '@/shared/api/recommendationReason'
import type { I18n } from '@/shared/i18n'

type ReasonTextInput = Pick<I18n, 't' | 'tp'> & {
  reason: RecommendationReason
  exploration?: boolean
}

/** The "Why this?" line for a recommended track, in the listener's language. */
export const reasonText = ({
  exploration,
  reason,
  t,
  tp,
}: ReasonTextInput): string => {
  if (exploration) return t('reason.exploration')
  const { kind, label } = reason
  switch (kind) {
    case 'SIMILAR_TO_TRACK':
      return label
        ? t('reason.similarToTrack', { name: label })
        : t('reason.similar')
    case 'FOLLOWED_ARTIST':
      return label
        ? t('reason.followedArtist', { name: label })
        : t('reason.followed')
    case 'PICKED_GENRE':
      return label
        ? t('reason.pickedGenre', { name: label })
        : t('reason.picked')
    case 'FRIENDS_LISTENING':
      return tp({ count: reason.friends ?? 1, key: 'reason.friends' })
    case 'NEW_RELEASE':
      return t('reason.newRelease')
    case 'POPULAR':
      return t('reason.popular')
  }
}
