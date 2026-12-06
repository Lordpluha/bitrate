import { createZodDto } from 'nestjs-zod'
import { z } from 'zod'

export const MAX_PICKED_GENRES = 10
export const MAX_PICKED_ARTISTS = 30

export const SaveTastePickerSchema = z.strictObject({
  genreIds: z.array(z.uuid()).max(MAX_PICKED_GENRES).describe('Genres the listener likes'),
  artistIds: z
    .array(z.uuid())
    .max(MAX_PICKED_ARTISTS)
    .describe('Artists the listener likes; they are followed'),
})

export type SaveTastePickerInput = z.infer<typeof SaveTastePickerSchema>

export class SaveTastePickerDto extends createZodDto(SaveTastePickerSchema) {}
