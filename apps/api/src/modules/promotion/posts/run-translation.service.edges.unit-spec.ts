import { beforeEach, describe, expect, it, jest } from '@jest/globals'
import { type PrismaMock, prismaMock, resetPrismaMock } from '@test/mocks'
import { PromotionModelUnavailableError } from '../ai/generator'
import { RunTranslationService } from './run-translation.service'
import type { Translator } from './translation'

const ARTIST = 'a0000000-0000-7000-8000-000000000001'
const TRANSLATION = 'f0000000-0000-7000-8000-000000000001'

interface Row {
  state?: string
  language?: string
  hashtags?: string[]
}

describe('RunTranslationService edge cases', () => {
  let prisma: PrismaMock
  let translator: { translate: jest.Mock }
  let service: RunTranslationService

  const row = ({ state = 'TRANSLATING', language = 'uk', hashtags = ['#afterglow'] }: Row = {}) =>
    prisma.promotionPostTranslation.findUnique.mockResolvedValue({
      state,
      language,
      sourceRevision: 2,
      post: {
        text: 'Afterglow is out.',
        hashtags,
        step: {
          plan: {
            release: {
              title: 'Afterglow',
              trackDrafts: [],
              owner: { id: ARTIST, username: 'demo' },
            },
          },
        },
      },
    } as never)

  beforeEach(() => {
    resetPrismaMock()
    prisma = prismaMock
    translator = { translate: jest.fn(() => Promise.resolve({ text: 'Текст', model: 'm' })) }
    service = new RunTranslationService(prisma, translator as unknown as Translator)
  })

  it('reads the translation with its post, release names and owner', async () => {
    row()
    prisma.promotionPost.findFirst.mockResolvedValue({ revision: 2 } as never)
    await service.run(TRANSLATION)
    expect(prisma.promotionPostTranslation.findUnique).toHaveBeenCalledWith({
      where: { id: TRANSLATION },
      select: {
        state: true,
        language: true,
        sourceRevision: true,
        post: {
          select: {
            text: true,
            hashtags: true,
            step: {
              select: {
                plan: {
                  select: {
                    release: {
                      select: {
                        title: true,
                        trackDrafts: { where: { deletedAt: null }, select: { title: true } },
                        owner: {
                          select: {
                            id: true,
                            username: true,
                            promotionProfile: { select: { voiceForm: true } },
                          },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    })
    expect(prisma.promotionPost.findFirst).toHaveBeenCalledWith({
      where: { translations: { some: { id: TRANSLATION } } },
      select: { revision: true },
    })
  })

  it('ignores a translation that no longer exists', async () => {
    prisma.promotionPostTranslation.findUnique.mockResolvedValue(null)
    await expect(service.run(TRANSLATION)).resolves.toBeUndefined()
    expect(translator.translate).not.toHaveBeenCalled()
  })

  it('ignores a translation that is no longer TRANSLATING', async () => {
    row({ state: 'MACHINE' })
    await service.run(TRANSLATION)
    expect(translator.translate).not.toHaveBeenCalled()
    expect(prisma.promotionPostTranslation.updateMany).not.toHaveBeenCalled()
  })

  it('ignores a TRANSLATING row in an unsupported language', async () => {
    row({ language: 'xx' })
    await service.run(TRANSLATION)
    expect(translator.translate).not.toHaveBeenCalled()
    expect(prisma.promotionPostTranslation.updateMany).not.toHaveBeenCalled()
  })

  it('translates only the text when the post has no hashtags', async () => {
    row({ hashtags: [] })
    prisma.promotionPost.findFirst.mockResolvedValue({ revision: 2 } as never)
    await service.run(TRANSLATION)
    expect(translator.translate).toHaveBeenCalledWith(
      expect.objectContaining({ source: 'Afterglow is out.' }),
    )
  })

  it('stores the result as STALE when the post is gone meanwhile', async () => {
    row()
    prisma.promotionPost.findFirst.mockResolvedValue(null)
    await service.run(TRANSLATION)
    expect(prisma.promotionPostTranslation.updateMany).toHaveBeenCalledWith({
      where: { id: TRANSLATION, state: 'TRANSLATING' },
      data: { text: 'Текст', state: 'STALE', aiGenerated: true, rating: null },
    })
  })

  it('marks the translation FAILED when the model is unavailable', async () => {
    row()
    translator.translate.mockImplementation(() =>
      Promise.reject(new PromotionModelUnavailableError('translate')),
    )
    await service.run(TRANSLATION)
    expect(prisma.promotionPostTranslation.updateMany).toHaveBeenCalledWith({
      where: { id: TRANSLATION, state: 'TRANSLATING' },
      data: { state: 'FAILED' },
    })
  })

  it('rethrows an unexpected error so the job retries, leaving the row TRANSLATING', async () => {
    row()
    const boom = new Error('network')
    translator.translate.mockImplementation(() => Promise.reject(boom))
    await expect(service.run(TRANSLATION)).rejects.toBe(boom)
    expect(prisma.promotionPostTranslation.updateMany).not.toHaveBeenCalled()
  })
})
