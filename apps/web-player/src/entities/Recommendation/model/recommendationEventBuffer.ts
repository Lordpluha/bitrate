/** Most events sent in one request; the API accepts up to 100. */
export const MAX_EVENTS_PER_BATCH = 100

/**
 * Collects events and hands them out in batches: whenever a batch fills up, and on `drain`
 * (a timer, the page being hidden). Each event is handed out once.
 */
type EventBufferInput<Event> = { send: (batch: Event[]) => void }

export const createEventBuffer = <Event>({ send }: EventBufferInput<Event>) => {
  let pending: Event[] = []
  const drain = () => {
    while (pending.length > 0) {
      send(pending.slice(0, MAX_EVENTS_PER_BATCH))
      pending = pending.slice(MAX_EVENTS_PER_BATCH)
    }
  }
  return {
    add({ event }: { event: Event }) {
      pending.push(event)
      if (pending.length >= MAX_EVENTS_PER_BATCH) drain()
    },
    drain,
    size: () => pending.length,
  }
}
