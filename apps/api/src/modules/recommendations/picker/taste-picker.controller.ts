import type { UserEntity } from '@modules/users/entities'
import { CurrentUser } from '@modules/users-auth/decorators/current-user.decorator'
import { UserAuth } from '@modules/users-auth/users-auth.guard'
import { Body, Controller, Get, HttpCode, Post, Put, Query } from '@nestjs/common'
import { ApiTags } from '@nestjs/swagger'
import { ZodValidationPipe } from 'nestjs-zod'
import {
  GetTastePickerSwagger,
  SaveTastePickerSwagger,
  SkipTastePickerSwagger,
} from './decorators/taste-picker.decorators'
import { type SaveTastePickerDto, SaveTastePickerSchema } from './dtos/save-taste-picker.dto'
import { TastePickerService } from './taste-picker.service'

/** Slugs from `?genres=a,b`; at most 10, blanks dropped. */
const parseSlugs = (value: string | undefined) =>
  (value ?? '')
    .split(',')
    .map((slug) => slug.trim())
    .filter(Boolean)
    .slice(0, 10)

/** The onboarding taste picker (docs/specs/recommendations.md, stage 2). */
@ApiTags('Recommendations')
@UserAuth()
@Controller({ path: 'me/taste/picker', version: '1' })
export class TastePickerController {
  constructor(private readonly picker: TastePickerService) {}

  @GetTastePickerSwagger()
  @Get('')
  options(@CurrentUser() user: UserEntity, @Query('genres') genres?: string) {
    return this.picker.options(user.id, parseSlugs(genres))
  }

  @SaveTastePickerSwagger()
  @HttpCode(204)
  @Put('')
  save(
    @CurrentUser() user: UserEntity,
    @Body(new ZodValidationPipe(SaveTastePickerSchema)) dto: SaveTastePickerDto,
  ) {
    return this.picker.save(user.id, dto)
  }

  @SkipTastePickerSwagger()
  @HttpCode(204)
  @Post('skip')
  skip(@CurrentUser() user: UserEntity) {
    return this.picker.skip(user.id)
  }
}
