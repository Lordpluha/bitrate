import { ApiProperty } from '@nestjs/swagger'

/** A genre offered in the taste picker. */
export class TastePickerGenreEntity {
  @ApiProperty({ format: 'uuid' })
  id: string

  @ApiProperty()
  slug: string

  @ApiProperty()
  name: string

  @ApiProperty({ nullable: true })
  color: string | null

  @ApiProperty({ nullable: true })
  cover: string | null
}

/** An artist offered in the taste picker. */
export class TastePickerArtistEntity {
  @ApiProperty({ format: 'uuid' })
  id: string

  @ApiProperty()
  username: string

  @ApiProperty({ nullable: true })
  avatar: string | null

  @ApiProperty()
  verified: boolean
}

/** What the taste picker shows, and what the listener already chose. */
export class TastePickerEntity {
  /** `PENDING` until the listener saves (`DONE`) or skips (`SKIPPED`) the picker. */
  @ApiProperty({ enum: ['PENDING', 'DONE', 'SKIPPED'] })
  status: 'PENDING' | 'DONE' | 'SKIPPED'

  @ApiProperty({ type: TastePickerGenreEntity, isArray: true })
  genres: TastePickerGenreEntity[]

  @ApiProperty({ type: TastePickerArtistEntity, isArray: true })
  artists: TastePickerArtistEntity[]

  @ApiProperty({ type: String, isArray: true })
  pickedGenreIds: string[]

  @ApiProperty({ type: String, isArray: true })
  followedArtistIds: string[]
}
