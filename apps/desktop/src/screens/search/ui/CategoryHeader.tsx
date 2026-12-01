import type { BrowseCategory } from '@/entities/discovery/api/browseCategoriesQuery'
import { useT } from '@/shared/i18n/useT'

export type CategoryHeaderProps = {
  /** The genre when the list has it; the banner still shows `name` while it loads. */
  category: BrowseCategory | null
  name: string
}

/** The design's genre banner: its colour washing down into the card surface. */
export const CategoryHeader = ({ category, name }: CategoryHeaderProps) => {
  const t = useT()

  return (
    <header
      className="flex min-h-[200px] flex-col justify-end gap-2 rounded-2xl bg-linear-to-b from-primary/60 to-card p-7"
      style={
        category?.color
          ? { backgroundImage: `linear-gradient(to bottom, ${category.color}, var(--color-card))` }
          : undefined
      }
    >
      <p className="font-semibold text-white/90 text-xs">{t('search.category')}</p>
      <h1 className="font-display font-semibold text-[56px] text-white leading-none">{name}</h1>
      {category?.description && <p className="text-white/80 text-xs">{category.description}</p>}
    </header>
  )
}
