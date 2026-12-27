import { z } from 'zod'

export const tastePickerSchema = z.looseObject({
  artists: z.array(
    z.looseObject({
      avatar: z.string().nullable(),
      id: z.string(),
      username: z.string(),
      verified: z.boolean(),
    }),
  ),
  followedArtistIds: z.array(z.string()),
  genres: z.array(
    z.looseObject({
      color: z.string().nullable(),
      cover: z.string().nullable(),
      id: z.string(),
      name: z.string(),
      slug: z.string(),
    }),
  ),
  pickedGenreIds: z.array(z.string()),
  /** `PENDING` until the listener saves (`DONE`) or skips (`SKIPPED`) the picker. */
  status: z.enum(['PENDING', 'DONE', 'SKIPPED']),
})

export type TastePicker = z.infer<typeof tastePickerSchema>
export type TastePickerGenre = TastePicker['genres'][number]
export type TastePickerArtist = TastePicker['artists'][number]

/** Limits the API enforces on one save. */
export const MAX_PICKED_GENRES = 10
export const MAX_PICKED_ARTISTS = 30
