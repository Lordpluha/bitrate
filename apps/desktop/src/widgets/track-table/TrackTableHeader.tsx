import { Clock3 } from 'lucide-react'
import { useT } from '@/shared/i18n/useT'

export type TrackTableHeaderProps = {
  showAlbum: boolean
}

const cellClass = 'h-9 border-border border-b font-normal text-muted-foreground text-xs'

/** The design's `Track Table/Header`: #, Title, Album and the duration clock. */
export const TrackTableHeader = ({ showAlbum }: TrackTableHeaderProps) => {
  const t = useT()

  return (
    <thead>
      <tr>
        <th className={`${cellClass} w-[42px] text-center`} scope="col">
          {t('content.table.number')}
        </th>
        <th className={`${cellClass} text-left`} scope="col">
          {t('content.table.title')}
        </th>
        {showAlbum && (
          <th className={`${cellClass} w-[260px] text-left`} scope="col">
            {t('content.table.album')}
          </th>
        )}
        <th className={`${cellClass} w-[90px] pr-3 text-right`} scope="col">
          <Clock3 aria-hidden="true" className="ml-auto size-4" />
          <span className="sr-only">{t('content.table.duration')}</span>
        </th>
      </tr>
    </thead>
  )
}
