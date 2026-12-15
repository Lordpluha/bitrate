import { UpperCasePipe } from '@angular/common'
import { Component, computed, effect, inject } from '@angular/core'
import { RouterLink } from '@angular/router'
import { ListSupportKnowledgeGapsUseCase } from '@application/support'
import { DEFAULT_PAGE_SIZE } from '@domain/shared'
import type {
  SupportAudience,
  SupportChannel,
  SupportKnowledgeGap,
  SupportKnowledgeGapOutcome,
  SupportLocale,
} from '@domain/support'
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco'
import {
  CollectionStatus,
  type FilterOption,
  FilterMenu,
  PageHeader,
  Paginator,
  PanelBar,
  StateMessage,
  TablePanel,
} from '@presentation/components'
import { LocaleStore } from '@presentation/navigation'
import { ElapsedPipe } from '@presentation/pipes'
import { bindQueryState, createCollection } from '@presentation/state'
import { HlmBadgeImports } from '@spartan-ng/helm/badge'
import { HlmTableImports } from '@spartan-ng/helm/table'
import { AUDIENCE_LABEL, CHANNEL_LABEL } from './support-labels'
import { SUPPORT_AUDIENCES, SUPPORT_CHANNELS } from './support-inbox.query'
import {
  KNOWLEDGE_GAP_OUTCOMES,
  SUPPORT_LOCALES,
  supportKnowledgeGapsQueryCodec,
} from './support-knowledge-gaps.query'

const LOAD_ERROR = 'knowledgeGaps.error.load'

const OUTCOME_LABEL: Record<SupportKnowledgeGapOutcome, string> = {
  ungrounded: 'knowledgeGaps.outcome.ungrounded',
  'handed-off': 'knowledgeGaps.outcome.handed-off',
}

const OUTCOME_BADGE: Record<SupportKnowledgeGapOutcome, 'warning' | 'info'> = {
  ungrounded: 'warning',
  'handed-off': 'info',
}

/**
 * Questions the support assistant could not answer from the help articles: replies without
 * sources and handoffs, newest first, so the team knows which article to write. Read-only.
 */
@Component({
  selector: 'app-support-knowledge-gaps',
  imports: [
    CollectionStatus,
    ElapsedPipe,
    FilterMenu,
    HlmBadgeImports,
    HlmTableImports,
    PageHeader,
    Paginator,
    PanelBar,
    RouterLink,
    StateMessage,
    TablePanel,
    TranslocoPipe,
    UpperCasePipe,
  ],
  host: { class: 'flex flex-col gap-5 lg:gap-[22px]' },
  templateUrl: './support-knowledge-gaps.html',
})
export class SupportKnowledgeGaps {
  private readonly listGaps = inject(ListSupportKnowledgeGapsUseCase)
  private readonly transloco = inject(TranslocoService)
  private readonly locale = inject(LocaleStore).locale

  protected readonly channelLabel = CHANNEL_LABEL
  protected readonly audienceLabel = AUDIENCE_LABEL
  protected readonly outcomeLabel = OUTCOME_LABEL
  protected readonly outcomeBadge = OUTCOME_BADGE
  protected readonly query = bindQueryState({ codec: supportKnowledgeGapsQueryCodec })

  protected readonly collection = createCollection<SupportKnowledgeGap>({
    errorMessage: LOAD_ERROR,
    load: (page) => {
      const { outcome, channel, audience, locale } = this.query.state()
      return this.listGaps.execute({
        page,
        filter: {
          outcome: outcome ?? undefined,
          channel: channel ?? undefined,
          audience: audience ?? undefined,
          locale: locale ?? undefined,
        },
      })
    },
  })

  protected readonly failureText = computed(() => {
    const key = this.collection.failure()
    return key === null ? null : this.t(key)
  })

  protected readonly outcomeOptions = computed<FilterOption<SupportKnowledgeGapOutcome | null>[]>(
    () => [
      { value: null, label: this.t('knowledgeGaps.outcome.all') },
      ...KNOWLEDGE_GAP_OUTCOMES.map((outcome) => ({
        value: outcome,
        label: this.t(OUTCOME_LABEL[outcome]),
      })),
    ],
  )

  protected readonly channelOptions = computed<FilterOption<SupportChannel | null>[]>(() => [
    { value: null, label: this.t('support.channel.all') },
    ...SUPPORT_CHANNELS.map((channel) => ({
      value: channel,
      label: this.t(CHANNEL_LABEL[channel]),
    })),
  ])

  protected readonly audienceOptions = computed<FilterOption<SupportAudience | null>[]>(() => [
    { value: null, label: this.t('support.audience.all') },
    ...SUPPORT_AUDIENCES.map((audience) => ({
      value: audience,
      label: this.t(AUDIENCE_LABEL[audience]),
    })),
  ])

  protected readonly localeOptions = computed<FilterOption<SupportLocale | null>[]>(() => [
    { value: null, label: this.t('knowledgeGaps.locale.all') },
    ...SUPPORT_LOCALES.map((locale) => ({ value: locale, label: locale.toUpperCase() })),
  ])

  protected readonly narrowed = computed(() => {
    const { outcome, channel, audience, locale } = this.query.state()
    return outcome !== null || channel !== null || audience !== null || locale !== null
  })

  /** "1–20 of 64", or nothing while there is nothing to count. */
  protected readonly range = computed(() => {
    const total = this.collection.total()
    if (this.collection.loading() || this.collection.failure() || total === 0) return null
    const from = (this.collection.page() - 1) * DEFAULT_PAGE_SIZE + 1
    const to = from + this.collection.items().length - 1
    return { from, to, total }
  })

  constructor() {
    effect(() => {
      const { page } = this.query.state()
      void this.collection.show(page)
    })
  }

  protected setOutcome(outcome: SupportKnowledgeGapOutcome | null): void {
    this.query.patch({ outcome, page: 1 })
  }

  protected setChannel(channel: SupportChannel | null): void {
    this.query.patch({ channel, page: 1 })
  }

  protected setAudience(audience: SupportAudience | null): void {
    this.query.patch({ audience, page: 1 })
  }

  protected setLocale(locale: SupportLocale | null): void {
    this.query.patch({ locale, page: 1 })
  }

  protected clearFilters(): void {
    this.query.patch({ outcome: null, channel: null, audience: null, locale: null, page: 1 })
  }

  protected goToPage(page: number): void {
    this.query.patch({ page })
  }

  protected retry(): void {
    void this.collection.reload()
  }

  private t(key: string): string {
    return this.transloco.translate(key, {}, this.locale())
  }
}
