import { dateFacts } from './date-facts'
import { goalText } from './goal-text'
import type { KeptStep, ProfileFacts, ReleaseFacts } from './plan-facts'
import type { PlanWindow } from './plan-window'
import { releaseLine } from './release-line'

/**
 * The prompt and the grounding facts for one plan generation. The window goes only into the
 * prompt: its day numbers are not facts the copy may quote.
 */
export function buildPlanRequest(
  release: ReleaseFacts,
  profile: ProfileFacts,
  kept: readonly KeptStep[],
  window?: PlanWindow,
): { prompt: string; facts: string[] } {
  const audience = [profile.countries.join(', '), profile.audience].filter(Boolean).join(' · ')
  const lines = [
    releaseLine(release),
    `Artist: ${release.artistName}.`,
    release.bio ? `Artist bio: ${release.bio}` : 'Artist bio: none.',
    `Tracks: ${release.trackTitles.join('; ') || 'not listed'}.`,
    `Genres: ${release.genres.join(', ') || 'not listed'}.`,
    `Territories: ${release.territories.join(', ') || 'worldwide'}.`,
    `Goal: ${goalText(profile.goal, release.isOut)}.`,
    `Channels the artist uses: ${profile.channels.join(', ')}.`,
    `Time for promotion: ${profile.weeklyHours} hours a week.`,
    `Main audience: ${audience || 'not described'}.`,
    `Voice: ${profile.voiceWords.join(', ') || 'not described'}.`,
    ...profile.voiceExamples.map((example, i) => `Example post ${i + 1} by the artist: ${example}`),
  ]
  if (kept.length > 0) {
    lines.push(
      'The artist already kept these steps; do not repeat them:',
      ...kept.map((step) => `- day ${step.offsetDays}, ${step.kind}: ${step.title}`),
    )
  }
  const facts = [
    ...lines,
    ...dateFacts(release.releaseDate),
    String(release.releaseDate.getUTCFullYear()),
  ]
  const days = window ? [`Allowed offsetDays: from ${window.from} to ${window.to}.`] : []
  return { prompt: [...lines, ...days].join('\n'), facts }
}
