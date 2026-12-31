import type { PostsOutput } from './posts-output.schema'

/** The readable text of all drafts, hashtags included, for the grounding check. */
export const postsText = (output: PostsOutput) =>
  output.posts.map((post) => `${post.text}\n${post.hashtags.join(' ')}`).join('\n')
