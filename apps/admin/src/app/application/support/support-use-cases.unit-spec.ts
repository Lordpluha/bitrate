import { TestBed } from '@angular/core/testing'
import { beforeEach, describe, expect, it } from 'vitest'
import { DEFAULT_PAGE_SIZE, type Page } from '@domain/shared'
import { type SupportInboxItem, SupportInboxRepository } from '@domain/support'
import { StubSupportInboxRepository, SUPPORT_ID, supportConversation } from '@testing/support'
import { GetSupportConversationUseCase } from './get-support-conversation.use-case'
import { ListSupportConversationsUseCase } from './list-support-conversations.use-case'
import { ReplyToSupportConversationUseCase } from './reply-to-support-conversation.use-case'
import { ResolveSupportConversationUseCase } from './resolve-support-conversation.use-case'

describe('support use cases', () => {
  let inbox: StubSupportInboxRepository

  beforeEach(() => {
    TestBed.resetTestingModule()
    inbox = new StubSupportInboxRepository()
    TestBed.configureTestingModule({
      providers: [{ provide: SupportInboxRepository, useValue: inbox }],
    })
  })

  it('sends the reply without surrounding whitespace', async () => {
    inbox.replyMock.mockResolvedValue(supportConversation({ state: 'operator' }))

    const updated = await TestBed.inject(ReplyToSupportConversationUseCase).execute({
      id: SUPPORT_ID,
      text: '  We are on it \n',
    })

    expect(inbox.replyMock).toHaveBeenCalledWith({ id: SUPPORT_ID, text: 'We are on it' })
    expect(updated.state).toBe('operator')
  })

  it('resolves an open ticket', async () => {
    const resolved = supportConversation({ state: 'resolved' })
    inbox.resolveMock.mockResolvedValue(resolved)

    await expect(
      TestBed.inject(ResolveSupportConversationUseCase).execute(supportConversation()),
    ).resolves.toBe(resolved)
    expect(inbox.resolveMock).toHaveBeenCalledWith(SUPPORT_ID)
  })

  it('leaves a resolved ticket alone', async () => {
    const conversation = supportConversation({
      ticket: { ...supportConversation().ticket, status: 'resolved' },
    })

    await expect(
      TestBed.inject(ResolveSupportConversationUseCase).execute(conversation),
    ).resolves.toBe(conversation)
    expect(inbox.resolveMock).not.toHaveBeenCalled()
  })

  it('loads one conversation by id', async () => {
    const conversation = supportConversation()
    inbox.getByIdMock.mockResolvedValue(conversation)

    await expect(TestBed.inject(GetSupportConversationUseCase).execute(SUPPORT_ID)).resolves.toBe(
      conversation,
    )
    expect(inbox.getByIdMock).toHaveBeenCalledWith(SUPPORT_ID)
  })

  it('lists one inbox page with the default size and an empty filter', async () => {
    const page: Page<SupportInboxItem> = { items: [], total: 0, page: 3, limit: DEFAULT_PAGE_SIZE }
    inbox.listMock.mockResolvedValue(page)

    await expect(
      TestBed.inject(ListSupportConversationsUseCase).execute({ page: 3 }),
    ).resolves.toBe(page)
    expect(inbox.listMock).toHaveBeenCalledWith({ page: 3, limit: DEFAULT_PAGE_SIZE, filter: {} })
  })

  it('passes the inbox filter through to the list', async () => {
    inbox.listMock.mockResolvedValue({ items: [], total: 0, page: 1, limit: DEFAULT_PAGE_SIZE })
    const filter = { status: 'open' as const, channel: 'web' as const }

    await TestBed.inject(ListSupportConversationsUseCase).execute({ page: 1, filter })

    expect(inbox.listMock).toHaveBeenCalledWith({ page: 1, limit: DEFAULT_PAGE_SIZE, filter })
  })
})
