import { cn } from '@bitrate/ui-react'
import type { TastePickerArtist } from '@entities/Taste'
import { MediaImage } from '@shared/ui/MediaImage'
import { getArtistAvatarUrl } from '@shared/utils/mediaUrl'
import { BadgeCheck, Check } from 'lucide-react'

type ArtistChoiceProps = {
  artist: TastePickerArtist
  disabled: boolean
  onToggle: () => void
  selected: boolean
}

/** One artist: a round avatar and name; picking one follows the artist on save. */
export const ArtistChoice = ({
  artist,
  disabled,
  onToggle,
  selected,
}: ArtistChoiceProps) => (
  <button
    aria-pressed={selected}
    className={cn(
      'flex flex-col items-center gap-2 rounded-lg p-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
      disabled && 'cursor-not-allowed opacity-50',
    )}
    disabled={disabled}
    onClick={onToggle}
    type="button"
  >
    <span
      className={cn(
        'relative h-20 w-20 rounded-full ring-1 ring-border',
        selected && 'ring-2 ring-primary',
      )}
    >
      <MediaImage
        alt=""
        className="h-full w-full rounded-full object-cover"
        fallback="artist"
        height={80}
        src={getArtistAvatarUrl(artist.avatar)}
        unoptimized
        width={80}
      />
      {selected ? (
        <span className="absolute right-0 bottom-0 rounded-full bg-primary p-1 text-primary-foreground">
          <Check aria-hidden className="h-3 w-3" />
        </span>
      ) : null}
    </span>
    <span className="flex max-w-full items-center gap-1">
      <span className="truncate">{artist.username}</span>
      {artist.verified ? (
        <BadgeCheck aria-hidden className="h-3.5 w-3.5 shrink-0 text-primary" />
      ) : null}
    </span>
  </button>
)
