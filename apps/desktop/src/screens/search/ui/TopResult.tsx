import type { ReactNode } from 'react'
import { SEARCH_TYPES, type SearchResult, type SearchType } from '@/shared/api/schemas/search'
import { useT } from '@/shared/i18n/useT'
import { AppLink } from '@/shared/ui/AppLink'
import { Cover } from '@/shared/ui/Cover'
import { hitCover } from '../model/hitCover'
import { hitHref } from '../model/hitHref'

export type TopResultProps = {
  hit: SearchResult
  onPlayTrack: (trackId: string) => void
}

const isSearchType = (value: string): value is SearchType =>
  SEARCH_TYPES.some((type) => type === value)

const cardClass =
  'flex h-full w-full flex-col items-start gap-5 rounded-2xl border border-border bg-card p-5 text-left transition-colors hover:bg-surface-hover'

/** The design's `Top result` card; a song plays, anything else opens its page. */
export const TopResult = ({ hit, onPlayTrack }: TopResultProps) => {
  const t = useT()
  const type = isSearchType(hit.type) ? hit.type : 'tracks'
  const href = hitHref(hit, type)
  const kind = type === 'tracks' ? t('search.song') : t(`search.types.${type}`)

  const body: ReactNode = (
    <>
      <Cover className="size-[92px]" round={type === 'artists'} src={hitCover(hit, type)} />
      <span className="flex min-w-0 flex-col gap-2">
        <span className="truncate font-display font-semibold text-[28px] text-foreground">
          {hit.title}
        </span>
        <span className="flex min-w-0 items-center gap-2 text-[13px] text-muted-foreground">
          <span className="rounded-full bg-muted px-2 py-0.5 font-semibold text-foreground text-xs">
            {kind}
          </span>
          {type !== 'artists' && <span className="truncate">{hit.subtitle}</span>}
        </span>
      </span>
    </>
  )

  return href ? (
    <AppLink className={cardClass} href={href}>
      {body}
    </AppLink>
  ) : (
    <button className={cardClass} onClick={() => onPlayTrack(hit.id)} type="button">
      {body}
    </button>
  )
}
