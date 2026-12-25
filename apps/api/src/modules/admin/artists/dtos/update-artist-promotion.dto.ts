import { createZodDto } from 'nestjs-zod'
import { z } from 'zod'

export const UpdateArtistPromotionSchema = z.strictObject({
  enabled: z.boolean().describe('Whether the artist may use AI promotion'),
})

export class UpdateArtistPromotionDto extends createZodDto(UpdateArtistPromotionSchema) {}
