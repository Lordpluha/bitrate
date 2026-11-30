import { Clock3 } from 'lucide-react'
import { useT } from '@/shared/i18n/useT'

export type TrackTableHeaderProps = {
  showAlbum: boolean
}

/** The design's `Track Table/Header`: #, Title, Album and the duration clock. */
export const TrackTableHeader = ({ showAlbum }: TrackTableHeaderProps) => {
  const t = useT()

  return (
    <div
      className="flex h-9 items-center border-border border-b text-muted-foreground text-xs"
      role="row"
    >
      <span className="w-[42px] text-center" role="columnheader">
        {t('content.table.number')}
      </span>
      <span className="flex-1" role="columnheader">
        {t('content.table.title')}
      </span>
      {showAlbum && (
        <span className="w-[260px]" role="columnheader">
          {t('content.table.album')}
        </span>
      )}
      <span className="flex w-[90px] justify-end pr-3" role="columnheader">
        <Clock3 aria-label={t('content.table.duration')} className="size-4" />
      </span>
    </div>
  )
}
