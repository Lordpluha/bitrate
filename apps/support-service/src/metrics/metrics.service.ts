import { Injectable } from '@nestjs/common'
import { Counter, collectDefaultMetrics, Gauge, Registry } from '@prometheus-io/client'

/** What became of a message: done, given back to the queue for a retry, or sent to the DLQ. */
export type EventOutcome = 'handled' | 'failed' | 'invalid'

/** Metrics of the process and of the events it consumed. */
@Injectable()
export class MetricsService {
  private readonly registry = new Registry()
  private readonly eventsTotal = new Counter({
    name: 'bitrate_support_events_total',
    help: 'Events taken from the queue, by outcome.',
    labelNames: ['event', 'outcome'],
    registers: [this.registry],
  })

  private readonly outboxOldestSeconds = new Gauge({
    name: 'bitrate_support_telegram_outbox_oldest_seconds',
    help: 'Age of the oldest Telegram message the broker has not taken yet.',
    registers: [this.registry],
  })

  constructor() {
    collectDefaultMetrics({ register: this.registry })
  }

  countEvent(event: string, outcome: EventOutcome) {
    this.eventsTotal.inc({ event, outcome })
  }

  setOutboxAge(ageMs: number) {
    this.outboxOldestSeconds.set(ageMs / 1000)
  }

  render() {
    return this.registry.metrics()
  }
}
