import { SUPPORTED_LOCALES } from '@bitrate/support-core'
import {
  KNOWLEDGE_GAP_OUTCOMES,
  PaginatedSupportKnowledgeGapEntity,
  SUPPORT_AUDIENCES,
  SUPPORT_CHANNELS,
} from '@modules/support'
import { applyDecorators, HttpStatus } from '@nestjs/common'
import { ApiExtraModels, ApiOperation, ApiQuery, ApiResponse, getSchemaPath } from '@nestjs/swagger'

/** Swagger for the knowledge gaps list. */
export function ListSupportKnowledgeGapsSwagger() {
  return applyDecorators(
    ApiExtraModels(PaginatedSupportKnowledgeGapEntity),
    ApiOperation({
      summary: 'List questions the assistant answered without sources or handed off, newest first',
    }),
    ApiQuery({ name: 'page', required: false, type: Number }),
    ApiQuery({ name: 'limit', required: false, type: Number }),
    ApiQuery({ name: 'channel', required: false, enum: SUPPORT_CHANNELS }),
    ApiQuery({ name: 'audience', required: false, enum: SUPPORT_AUDIENCES }),
    ApiQuery({ name: 'locale', required: false, enum: SUPPORTED_LOCALES }),
    ApiQuery({ name: 'outcome', required: false, enum: KNOWLEDGE_GAP_OUTCOMES }),
    ApiResponse({
      status: HttpStatus.OK,
      schema: { $ref: getSchemaPath(PaginatedSupportKnowledgeGapEntity) },
    }),
  )
}
