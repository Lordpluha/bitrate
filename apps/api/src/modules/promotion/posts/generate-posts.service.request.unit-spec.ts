import { beforeEach, describe, expect, it } from '@jest/globals'
import { mockTransaction, type PrismaMock, prismaMock, resetPrismaMock } from '@test/mocks'
import type { GenerationRequest, PromotionGenerator } from '../ai/generator'
import { GeneratePostsService } from './generate-posts.service'
import {
  GEN_POST,
  GEN_STEP,
  generatorMock,
  type StepProfile,
  stepRow,
} from './generate-posts.service.fixtures'
import type { PostsOutput } from './generation'

const OUTPUT: PostsOutput = {
  posts: [
    { channel: 'INSTAGRAM', text: 'Afterglow arrives Sep 26.', hashtags: ['#afterglow', '#new'] },
    { channel: 'TIKTOK', text: 'Hook.', hashtags: [] },
  ],
}

describe('GeneratePostsService request and save', () => {
  let prisma: PrismaMock
  let generator: ReturnType<typeof generatorMock>
  let service: GeneratePostsService

  beforeEach(() => {
    resetPrismaMock()
    prisma = prismaMock
    mockTransaction(prisma)
    generator = generatorMock()
    generator.generate.mockResolvedValue({ model: 'anthropic:test', output: OUTPUT })
    prisma.promotionPost.upsert.mockResolvedValue({ id: GEN_POST } as never)
    service = new GeneratePostsService(prisma, generator as unknown as PromotionGenerator)
  })

  const requestFor = async (
    profile?: StepProfile | null,
  ): Promise<GenerationRequest<PostsOutput>> => {
    prisma.promotionPlanStep.findUnique.mockResolvedValue(stepRow({ profile }) as never)
    await service.generate(GEN_STEP)
    const request = generator.generate.mock.calls[0]?.[0]
    if (!request) throw new Error('the generator was not called')
    return request
  }

  it('grounds the prompt in the tracks, the artist and the voice', async () => {
    const { prompt, facts } = await requestFor()
    const lines = prompt.split('\n')
    expect(lines).toContain('Tracks: Afterglow; Night Drive.')
    expect(lines).toContain('Artist: demo. Bio: Played 120 shows.')
    expect(lines).toContain('Genres: synth pop.')
    expect(lines).toContain('Goal: new followers on Bitrate.')
    expect(lines).toContain('Who listens: Night drivers.')
    expect(lines).toContain('Voice: calm.')
    expect(lines).toContain('Example post 1 by the artist: Wrote this at 3 a.m.')
    expect(facts).toContain('Artist: demo. Bio: Played 120 shows.')
  })

  it('writes without a voice when the artist has no promotion profile', async () => {
    const { prompt } = await requestFor(null)
    expect(prompt.split('\n')).toContain('Voice: not described.')
    expect(prompt).not.toContain('Example post')
    expect(prompt).not.toContain('Goal:')
  })

  it('sends back a draft that is not in English', async () => {
    const { check } = await requestFor()
    const post = (text: string): PostsOutput => ({
      posts: [{ channel: 'INSTAGRAM', text, hashtags: [] }],
    })
    expect(check?.(post('Afterglow вийде цієї весни.'))).toEqual([
      { kind: 'language', value: 'вийде цієї весни' },
    ])
    expect(check?.(OUTPUT)).toEqual([])
  })

  it('lets the grounding check read every draft with its hashtags', async () => {
    const { textOf } = await requestFor()
    expect(textOf(OUTPUT)).toBe('Afterglow arrives Sep 26.\n#afterglow #new\nHook.\n')
  })

  it('creates a missing master from the generated draft and stales its translations', async () => {
    await requestFor()
    expect(prisma.promotionPost.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        create: {
          stepId: GEN_STEP,
          channel: 'INSTAGRAM',
          text: 'Afterglow arrives Sep 26.',
          hashtags: ['#afterglow', '#new'],
        },
        select: { id: true },
      }),
    )
    expect(prisma.promotionPostTranslation.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: expect.objectContaining({ postId: GEN_POST }) }),
    )
  })
})
