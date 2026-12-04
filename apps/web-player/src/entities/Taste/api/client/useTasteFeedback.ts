'use client'

import { toast } from '@bitrate/ui-react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { sendTasteFeedback } from '@/entities/Taste/api/client/sendTasteFeedback'
import type { TasteFeedback } from '@/entities/Taste/model/tasteFeedback'
import { apiQueryKeys } from '@/shared/api/queryKeys'
import { useI18n } from '@/shared/i18n'

/** Sends taste feedback, refreshes the recommendations and offers to undo it. */
export const useTasteFeedback = () => {
  const { t } = useI18n()
  const queryClient = useQueryClient()
  const refreshFeed = () =>
    queryClient.invalidateQueries({ queryKey: apiQueryKeys.discovery.feed })
  const meta = { errorMessage: t('taste.failed') }

  const undo = useMutation({
    meta,
    mutationFn: sendTasteFeedback,
    onSuccess: refreshFeed,
  })
  const give = useMutation({
    meta,
    mutationFn: sendTasteFeedback,
    onSuccess: (_, input) => {
      toast.success(t(`taste.${input.feedback}.saved`), {
        action: {
          label: t('taste.undo'),
          onClick: () => undo.mutate({ ...input, isUndo: true }),
        },
      })
      return refreshFeed()
    },
  })

  return (input: TasteFeedback) => give.mutate(input)
}
