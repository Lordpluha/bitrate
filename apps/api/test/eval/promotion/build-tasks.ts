import type { GenerationRequest } from '@modules/promotion/ai/generator'
import {
  buildPlanRequest,
  dateFacts,
  PLAN_SYSTEM_PROMPT,
  type PlanOutput,
  PlanOutputSchema,
  planText,
} from '@modules/promotion/plans/generation'
import {
  buildPostsRequest,
  POSTS_SYSTEM_PROMPT,
  type PostsOutput,
  PostsOutputSchema,
} from '@modules/promotion/posts/generation'
import {
  buildTranslationRequest,
  checkTranslation,
  glossaryTerms,
  TRANSLATION_SYSTEM_PROMPT,
  type TranslationLanguage,
} from '@modules/promotion/posts/translation'
import { z } from 'zod'
import type { EvalFixture } from './eval-types'

const EVAL_ARTIST = 'eval'
const TranslationSchema = z.object({ text: z.string().min(1) })

const postsText = (output: PostsOutput) =>
  output.posts.map((post) => `${post.text}\n${post.hashtags.join(' ')}`).join('\n')

export function planTask({ release, profile }: EvalFixture): GenerationRequest<PlanOutput> {
  return {
    artistId: EVAL_ARTIST,
    task: 'plan',
    schema: PlanOutputSchema,
    system: PLAN_SYSTEM_PROMPT,
    ...buildPlanRequest(release, profile, []),
    textOf: planText,
  }
}

/** The same announcement step for every model, so copy is compared on equal input. */
export function copyTask({ release, profile }: EvalFixture): GenerationRequest<PostsOutput> {
  return {
    artistId: EVAL_ARTIST,
    task: 'copy',
    schema: PostsOutputSchema,
    system: POSTS_SYSTEM_PROMPT,
    ...buildPostsRequest({
      step: {
        title: 'Announce the release date',
        body: 'Tell people what is coming and when.',
        channels: profile.channels,
      },
      release,
      artist: { name: release.artistName, bio: release.bio },
      voice: { words: profile.voiceWords, examples: profile.voiceExamples },
    }),
    textOf: postsText,
  }
}

/** One fixed English master per fixture: every model translates the same text. */
export function englishMaster({ release }: EvalFixture): string {
  return [
    `${release.title} by ${release.artistName} is out ${dateFacts(release.scheduledAt)[1]}.`,
    'I finished it late at night and left the first take in. Save the date and hear it on Bitrate.',
    '#newmusic #outsoon',
  ].join('\n')
}

export function translationTask(
  fixture: EvalFixture,
  language: TranslationLanguage,
): GenerationRequest<{ text: string }> {
  const { release } = fixture
  const source = englishMaster(fixture)
  const terms = glossaryTerms(source, [release.title, ...release.trackTitles, release.artistName])
  return {
    artistId: EVAL_ARTIST,
    task: 'translate',
    schema: TranslationSchema,
    system: TRANSLATION_SYSTEM_PROMPT,
    ...buildTranslationRequest(source, language, terms),
    textOf: (output) => output.text,
    check: (output) => checkTranslation(source, output.text, terms),
  }
}
