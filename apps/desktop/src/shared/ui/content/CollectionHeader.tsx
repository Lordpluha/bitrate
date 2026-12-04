import type { ReactNode } from 'react'
import { Cover } from '../Cover'

export type CollectionHeaderProps = {
  /** `Album`, `Playlist`, `Single`… */
  kind: string
  title: string
  coverUrl: string | null
  /** The line under the title: owner or artist, year, length. */
  meta: ReactNode
  /** Replaces the cover, e.g. the Liked Songs gradient tile. */
  artwork?: ReactNode
}

/** The design's `Collection Header`: cover, kind, a 64 px title and the meta line on a wash. */
export const CollectionHeader = ({
  kind,
  title,
  coverUrl,
  meta,
  artwork,
}: CollectionHeaderProps) => (
  <header className="flex h-[260px] items-end gap-6 rounded-2xl bg-linear-to-b from-hero-wash to-card p-7">
    {artwork ?? <Cover className="size-[200px] rounded-xl shadow-2xl" src={coverUrl} />}
    <div className="flex min-w-0 flex-1 flex-col gap-2.5 pb-1">
      <span className="font-semibold text-[13px] text-foreground">{kind}</span>
      <h1 className="truncate font-bold font-display text-[64px] text-foreground leading-none tracking-[-0.6px]">
        {title}
      </h1>
      <div className="flex items-center gap-2 text-[13px] text-muted-foreground">{meta}</div>
    </div>
  </header>
)
