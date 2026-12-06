'use client'

import { Sparkles } from 'lucide-react'
import { reasonText } from '@/entities/Recommendation/lib/reasonText'
import type { RecommendationReason } from '@/shared/api/recommendationReason'
import { useI18n } from '@/shared/i18n'

type RecommendationReasonLineProps = {
  reason: RecommendationReason
  exploration?: boolean
}

/**
 * The "Why this?" line under a recommended track: one muted line, with the full text and the
 * question as its accessible description so it reads well when truncated.
 */
export const RecommendationReasonLine = ({
  exploration,
  reason,
}: RecommendationReasonLineProps) => {
  const { t, tp } = useI18n()
  const text = reasonText({ exploration, reason, t, tp })

  return (
    <p
      className="mt-1 flex items-center gap-1 px-2 text-xs text-muted-foreground"
      title={`${t('reason.whyThis')} ${text}`}
    >
      <Sparkles aria-hidden className="h-3 w-3 shrink-0" />
      <span className="sr-only">{t('reason.whyThis')}</span>
      <span className="truncate">{text}</span>
    </p>
  )
}
