import { applyDecorators } from '@nestjs/common'
import { ApiBody, ApiNoContentResponse, ApiOperation, ApiQuery, ApiResponse } from '@nestjs/swagger'
import { SaveTastePickerDto } from '../dtos/save-taste-picker.dto'
import { TastePickerEntity } from '../entities/taste-picker.entity'

export function GetTastePickerSwagger() {
  return applyDecorators(
    ApiOperation({
      summary: 'Taste picker: genres and artists to choose from',
      description:
        'Shown after sign-up and from settings. `status` says whether the listener already saved or skipped it.',
    }),
    ApiQuery({
      name: 'genres',
      required: false,
      description: 'Comma-separated genre slugs; artists are then offered from those genres',
    }),
    ApiResponse({ status: 200, type: TastePickerEntity }),
  )
}

export function SaveTastePickerSwagger() {
  return applyDecorators(
    ApiOperation({
      summary: 'Save the taste picker',
      description:
        'Replaces the picked genres and follows the picked artists (unpicking does not unfollow). Recommendations use them at once.',
    }),
    ApiBody({ type: SaveTastePickerDto }),
    ApiNoContentResponse({ description: 'Saved' }),
    ApiResponse({ status: 404, description: 'An unknown genre or artist' }),
  )
}

export function SkipTastePickerSwagger() {
  return applyDecorators(
    ApiOperation({
      summary: 'Skip the taste picker',
      description: 'It is not offered after sign-up again; it stays open from settings.',
    }),
    ApiNoContentResponse({ description: 'Skipped' }),
  )
}
