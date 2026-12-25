import { describe, expect, it } from '@jest/globals'
import { MetricsService } from './metrics.service'

const ROUTE = '/api/v1/tracks/:id'

function renderOne(route: string, status: number, durationMs: number): Promise<string> {
  const metrics = new MetricsService()
  metrics.record('GET', route, status, durationMs)
  return metrics.render()
}

const counterLine = (route: string, status: string) =>
  `bitrate_api_http_requests_total{method="GET",route="${route}",status="${status}"} 1`

const durationSum = (status: string, seconds: string) =>
  `bitrate_api_http_request_duration_seconds_sum{method="GET",route="${ROUTE}",status="${status}"} ${seconds}\n`

describe('MetricsService route label', () => {
  it('replaces an empty route with unknown', async () => {
    expect(await renderOne('', 200, 1)).toContain(counterLine('unknown', '200'))
  })

  it('keeps a route of exactly 256 characters', async () => {
    const route = 'r'.repeat(256)

    expect(await renderOne(route, 200, 1)).toContain(counterLine(route, '200'))
  })

  it('replaces a route of 257 characters with unknown', async () => {
    expect(await renderOne('r'.repeat(257), 200, 1)).toContain(counterLine('unknown', '200'))
  })
})

describe('MetricsService status label', () => {
  it.each([
    [100, '100'],
    [599, '599'],
    [99, '0'],
    [50, '0'],
    [600, '0'],
    [200.5, '0'],
  ])('labels status %p as %p', async (status, label) => {
    expect(await renderOne(ROUTE, status, 1)).toContain(counterLine(ROUTE, label))
  })
})

describe('MetricsService duration', () => {
  it.each([
    ['an infinite', Number.POSITIVE_INFINITY],
    ['a negative', -50],
  ])('observes %s duration as zero seconds', async (_kind, durationMs) => {
    expect(await renderOne(ROUTE, 200, durationMs)).toContain(durationSum('200', '0'))
  })

  it('converts milliseconds to seconds', async () => {
    expect(await renderOne(ROUTE, 200, 250)).toContain(durationSum('200', '0.25'))
  })
})

describe('MetricsService playback counters', () => {
  it('counts playback abuse per level', async () => {
    const metrics = new MetricsService()

    metrics.recordPlaybackAbuse('blocked')
    metrics.recordPlaybackAbuse('blocked')
    metrics.recordPlaybackAbuse('suspicious')

    const rendered = await metrics.render()
    expect(rendered).toContain('bitrate_api_playback_abuse_total{level="blocked"} 2')
    expect(rendered).toContain('bitrate_api_playback_abuse_total{level="suspicious"} 1')
  })

  it('counts degraded playback session checks per step', async () => {
    const metrics = new MetricsService()

    metrics.recordPlaybackSessionDegraded('charge')

    expect(await metrics.render()).toContain(
      'bitrate_api_playback_session_degraded_total{step="charge"} 1',
    )
  })
})
