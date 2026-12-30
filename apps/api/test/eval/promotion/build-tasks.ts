import type { GenerationRequest } from '@modules/promotion/ai/generator'
import {
  buildPlanRequest,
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
import { ENGLISH_POSTS, type EnglishPost } from './english-posts'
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

/** One fixed English post per fixture: every model translates the same text. */
export function englishPost({ id }: EvalFixture): EnglishPost {
  const post = ENGLISH_POSTS[id]
  if (!post) throw new Error(`Fixture ${id} has no English post to translate`)
  return post
}

/** The text sent to the translator, joined as production joins a post and its hashtags. */
export function englishMaster(fixture: EvalFixture): string {
  const { text, hashtags } = englishPost(fixture)
  return `${text}\n\n${hashtags}`
}

export function translationTask(
  fixture: EvalFixture,
  language: TranslationLanguage,
): GenerationRequest<{ text: string }> {
  const { release } = fixture
  const { voiceForm } = englishPost(fixture)
  const source = englishMaster(fixture)
  const terms = glossaryTerms(source, [release.title, ...release.trackTitles, release.artistName])
  return {
    artistId: EVAL_ARTIST,
    task: 'translate',
    schema: TranslationSchema,
    system: TRANSLATION_SYSTEM_PROMPT,
    ...buildTranslationRequest(source, language, terms, voiceForm),
    textOf: (output) => output.text,
    check: (output) => checkTranslation(source, output.text, terms),
  }
}
