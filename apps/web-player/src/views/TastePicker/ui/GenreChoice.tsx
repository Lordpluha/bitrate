import { cn } from '@bitrate/ui-react'
import type { TastePickerGenre } from '@entities/Taste'
import { Check } from 'lucide-react'

type GenreChoiceProps = {
  disabled: boolean
  genre: TastePickerGenre
  onToggle: () => void
  selected: boolean
}

/** One genre tile: pressed when picked, unavailable once the limit is reached. */
export const GenreChoice = ({
  disabled,
  genre,
  onToggle,
  selected,
}: GenreChoiceProps) => (
  <button
    aria-pressed={selected}
    className={cn(
      'relative flex h-16 items-end overflow-hidden rounded-lg bg-surface p-3 text-left text-sm font-semibold text-foreground ring-1 ring-border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
      selected && 'ring-2 ring-primary',
      disabled && 'cursor-not-allowed opacity-50',
    )}
    disabled={disabled}
    onClick={onToggle}
    type="button"
  >
    <span className="truncate">{genre.name}</span>
    {selected ? (
      <Check
        aria-hidden
        className="absolute top-2 right-2 h-4 w-4 text-primary"
      />
    ) : null}
  </button>
)
