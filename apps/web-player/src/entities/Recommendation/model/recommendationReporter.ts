import { sendRecommendationEvents } from '@/entities/Recommendation/api/client/sendRecommendationEvents'
import type { RecommendationEvent } from '@/entities/Recommendation/model/recommendationEvent'
import { createEventBuffer } from '@/entities/Recommendation/model/recommendationEventBuffer'

/** How long impressions wait before they are sent together. */
export const FLUSH_INTERVAL_MS = 30_000

const buffer = createEventBuffer<RecommendationEvent>({
  send: (events) => {
    /** Losing a batch only thins the metrics; it must never surface to the listener. */
    void sendRecommendationEvents({ events }).catch(() => undefined)
  },
})

let timer: ReturnType<typeof setTimeout> | null = null
let listensForHide = false

const flushWhenHidden = () => {
  if (document.visibilityState === 'hidden') flushRecommendationEvents()
}

/** Sends everything collected so far. */
export const flushRecommendationEvents = () => {
  if (timer) clearTimeout(timer)
  timer = null
  buffer.drain()
}

type ReportRecommendationEventInput = {
  event: Omit<RecommendationEvent, 'occurredAt'>
}

/**
 * Records one impression or action. Events go out in batches every 30 s, when a batch fills and
 * when the page is hidden (docs/specs/recommendations.md, AC-12).
 */
export const reportRecommendationEvent = ({
  event,
}: ReportRecommendationEventInput) => {
  buffer.add({ event: { ...event, occurredAt: new Date().toISOString() } })
  if (!listensForHide && typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', flushWhenHidden)
    listensForHide = true
  }
  if (!timer && buffer.size() > 0) {
    timer = setTimeout(flushRecommendationEvents, FLUSH_INTERVAL_MS)
  }
}
