import type { PromotionChannel } from '@prisma/client'
import { dateFacts, GOAL_TEXT, type ProfileFacts, type ReleaseFacts } from '../../plans/generation'
import { CHANNEL_FORMATS } from './channel-formats'

export interface PostsContext {
  step: { title: string; body: string; channels: readonly PromotionChannel[] }
  release: ReleaseFacts
  /** Null when the artist has no promotion profile. */
  profile: ProfileFacts | null
}

const profileLines = (profile: ProfileFacts | null) => [
  ...(profile ? [`Goal: ${GOAL_TEXT[profile.goal]}.`] : []),
  `Who listens: ${profile?.audience ?? 'not described'}.`,
  `Voice: ${profile?.voiceWords.join(', ') || 'not described'}.`,
  ...(profile?.voiceExamples ?? []).map(
    (example, i) => `Example post ${i + 1} by the artist: ${example}`,
  ),
]

/** The prompt and the grounding facts for the drafts of one POST step. */
export function buildPostsRequest(context: PostsContext): { prompt: string; facts: string[] } {
  const { step, release, profile } = context
  const lines = [
    `Release: "${release.title}" (${release.type.toLowerCase()}), out ${dateFacts(release.scheduledAt)[1]}.`,
    `Tracks: ${release.trackTitles.join('; ') || 'not listed'}.`,
    `Genres: ${release.genres.join(', ') || 'not listed'}.`,
    `Artist: ${release.artistName}. ${release.bio ? `Bio: ${release.bio}` : 'No bio.'}`,
    `Plan step: ${step.title}. ${step.body}`,
    ...profileLines(profile),
    'Write one draft for each channel:',
    ...step.channels.map(
      (channel) =>
        `- ${channel}: ${CHANNEL_FORMATS[channel].format}, at most ${CHANNEL_FORMATS[channel].maxLength} characters.`,
    ),
  ]
  const facts = [
    ...lines,
    ...dateFacts(release.scheduledAt),
    String(release.scheduledAt.getUTCFullYear()),
  ]
  return { prompt: lines.join('\n'), facts }
}
