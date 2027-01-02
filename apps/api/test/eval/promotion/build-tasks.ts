import type { GenerationRequest } from '@modules/promotion/ai/generator'
import {
  buildPlanRequest,
  PLAN_SYSTEM_PROMPT,
  type PlanOutput,
  planOutputSchema,
  planText,
  planWindow,
} from '@modules/promotion/plans/generation'
import {
  buildPostsRequest,
  findOtherLanguage,
  POSTS_SYSTEM_PROMPT,
  type PostsOutput,
  PostsOutputSchema,
  postsText,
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
/** A fixed today, so every run plans the same days. */
const EVAL_NOW = new Date('2027-02-01T12:00:00Z')
const TranslationSchema = z.object({ text: z.string().min(1) })

export function planTask({ release, profile }: EvalFixture): GenerationRequest<PlanOutput> {
  const window = planWindow(release.releaseDate, EVAL_NOW)
  return {
    artistId: EVAL_ARTIST,
    task: 'plan',
    schema: planOutputSchema(window),
    system: PLAN_SYSTEM_PROMPT,
    ...buildPlanRequest(release, profile, [], window),
    textOf: planText,
  }
}

const ANNOUNCE = {
  offsetDays: -21,
  title: 'Announce the release date',
  body: 'Tell people what is coming and when.',
}
const LISTEN_AGAIN = {
  offsetDays: 210,
  title: 'Bring people back to the release',
  body: 'Give people who missed it a reason to listen now.',
}

/** The same step for every model, so copy is compared on equal input. */
export function copyTask({ release, profile }: EvalFixture): GenerationRequest<PostsOutput> {
  return {
    artistId: EVAL_ARTIST,
    task: 'copy',
    schema: PostsOutputSchema,
    system: POSTS_SYSTEM_PROMPT,
    ...buildPostsRequest({
      step: { ...(release.isOut ? LISTEN_AGAIN : ANNOUNCE), channels: profile.channels },
      release,
      profile,
    }),
    textOf: postsText,
    check: (output) =>
      findOtherLanguage(output, [release.title, release.artistName, ...release.trackTitles]),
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
