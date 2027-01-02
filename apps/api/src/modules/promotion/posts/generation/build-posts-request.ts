import type { PromotionChannel } from '@prisma/client'
import {
  dateFacts,
  goalText,
  type ProfileFacts,
  type ReleaseFacts,
  releaseLine,
} from '../../plans/generation'
import { CHANNEL_FORMATS } from './channel-formats'
import { postMoment } from './post-moment'

export interface PostsContext {
  step: {
    offsetDays: number
    title: string
    body: string
    channels: readonly PromotionChannel[]
  }
  release: ReleaseFacts
  /** Null when the artist has no promotion profile. */
  profile: ProfileFacts | null
}

const profileLines = (profile: ProfileFacts | null, isOut: boolean) => [
  ...(profile ? [`Goal: ${goalText(profile.goal, isOut)}.`] : []),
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
    releaseLine(release),
    `Tracks: ${release.trackTitles.join('; ') || 'not listed'}.`,
    `Genres: ${release.genres.join(', ') || 'not listed'}.`,
    `Artist: ${release.artistName}. ${release.bio ? `Bio: ${release.bio}` : 'No bio.'}`,
    `Plan step: ${step.title}. ${step.body}`,
    postMoment(step.offsetDays, release),
    ...profileLines(profile, release.isOut || step.offsetDays > 0),
    'Write one draft for each channel:',
    ...step.channels.map(
      (channel) =>
        `- ${channel}: ${CHANNEL_FORMATS[channel].format}, at most ${CHANNEL_FORMATS[channel].maxLength} characters.`,
    ),
  ]
  const facts = [
    ...lines,
    ...dateFacts(release.releaseDate),
    String(release.releaseDate.getUTCFullYear()),
  ]
  return { prompt: lines.join('\n'), facts }
}
