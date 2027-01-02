import { ApiProperty } from '@nestjs/swagger'
import { GENRE_SUGGESTION_SOURCES, type GenreSuggestionSource } from '../genre-suggestion-ranking'
import { GenreOptionEntity } from './genre-option.entity'

export class GenreSuggestionEntity {
  @ApiProperty({ type: GenreOptionEntity })
  genre: GenreOptionEntity

  @ApiProperty({
    enum: GENRE_SUGGESTION_SOURCES,
    enumName: 'GenreSuggestionSource',
    description:
      'FILE_TAG: tagged in the uploaded audio file; AUDIO_ANALYSIS: heard in the audio by the genre model; RELEASE: chosen for other recordings on this release; ARTIST_HISTORY: one of the genres the artist uses most',
  })
  source: GenreSuggestionSource
}
