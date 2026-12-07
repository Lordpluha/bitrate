import type { ArtistEntity } from '@modules/artists/entities'
import { ArtistAuth } from '@modules/artists-auth/artists-auth.guard'
import { CurrentArtist } from '@modules/artists-auth/decorators/current-artist.decorator'
import { Controller, Get, Header, Param, ParseUUIDPipe } from '@nestjs/common'
import { ApiTags } from '@nestjs/swagger'
import { RecordingGenreSuggestionsSwagger } from './decorators'
import { RecordingGenreSuggestionsService } from './recording-genre-suggestions.service'

@ApiTags('Releases')
@Controller({ path: 'artists/me/releases', version: '1' })
export class RecordingGenreSuggestionsController {
  constructor(private readonly suggestions: RecordingGenreSuggestionsService) {}

  @RecordingGenreSuggestionsSwagger()
  @ArtistAuth()
  @Header('Cache-Control', 'private, no-store')
  @Get(':id/tracks/:trackId/genre-suggestions')
  suggest(
    @CurrentArtist() artist: ArtistEntity,
    @Param('id', ParseUUIDPipe) id: string,
    @Param('trackId', ParseUUIDPipe) trackId: string,
  ) {
    return this.suggestions.suggest(artist.id, id, trackId)
  }
}
