const GENRE_SLOTS = Array.from({ length: 10 }, (_, slot) => `genre-${slot}`)
const ARTIST_SLOTS = Array.from({ length: 6 }, (_, slot) => `artist-${slot}`)

type TastePickerSkeletonProps = { label: string }

/** The loading state: genre tiles and artist circles in the shape of the real grid. */
export const TastePickerSkeleton = ({ label }: TastePickerSkeletonProps) => (
  <div aria-label={label} className="flex flex-col gap-8" role="status">
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
      {GENRE_SLOTS.map((slot) => (
        <div className="h-16 animate-pulse rounded-lg bg-surface" key={slot} />
      ))}
    </div>
    <div className="grid grid-cols-3 gap-4 sm:grid-cols-5 lg:grid-cols-6">
      {ARTIST_SLOTS.map((slot) => (
        <div
          className="mx-auto h-20 w-20 animate-pulse rounded-full bg-surface"
          key={slot}
        />
      ))}
    </div>
  </div>
)
