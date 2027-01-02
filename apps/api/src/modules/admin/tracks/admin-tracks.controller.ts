import { pipeToResponse } from '@common/utils/stream'
import { SkipAudit } from '@infra/observability/skip-audit.decorator'
import {
  AuditContext,
  type AuditContextValue,
  BatchIdsDto,
  BatchIdsSchema,
  sendCsvExport,
  TakeDownReasonDto,
  TakeDownReasonSchema,
} from '@modules/admin/shared'
import type { AuthenticatedStaff } from '@modules/admin-auth'
import { AdminAuth, CurrentStaff, RequirePermission } from '@modules/admin-auth'
import { UnsatisfiableRangeError } from '@modules/tracks'
import {
  Body,
  Controller,
  Delete,
  Get,
  Head,
  HttpCode,
  HttpStatus,
  Logger,
  Param,
  ParseIntPipe,
  ParseUUIDPipe,
  Post,
  Query,
  Req,
  Res,
  type StreamableFile,
} from '@nestjs/common'
import { ApiTags } from '@nestjs/swagger'
import { Throttle } from '@nestjs/throttler'
import type { Request, Response } from 'express'
import { ZodValidationPipe } from 'nestjs-zod'
import { AdminTrackAudioService } from './admin-track-audio.service'
import { AdminTrackListService } from './admin-track-list.service'
import { AdminTracksService } from './admin-tracks.service'
import {
  DeleteTrackSwagger,
  ExportTracksSwagger,
  GetTrackSwagger,
  ListTrackProcessingAttemptsSwagger,
  ListTracksSwagger,
  ProbeTrackAudioSwagger,
  ReencryptStatusSwagger,
  ReencryptTracksSwagger,
  ReprocessTrackSwagger,
  RestoreTrackSwagger,
  StreamTrackAudioSwagger,
  TakeDownTracksBatchSwagger,
} from './decorators'
import {
  type ExportAdminTracksQueryDto,
  ExportAdminTracksQuerySchema,
  type ListAdminTracksQueryDto,
  ListAdminTracksQuerySchema,
  type ListProcessingAttemptsQueryDto,
  ListProcessingAttemptsQuerySchema,
  type ReencryptTracksDto,
  ReencryptTracksSchema,
} from './dtos'

/** No CDN sits in front of this route — it is a review surface, not a distribution path. */
const AUDIO_CACHE_CONTROL = 'private, no-store'

/** Playback issues many Range requests per track, so both audio routes get a higher limit. */
const AUDIO_THROTTLE = { default: { ttl: 60_000, limit: 1_200 } }

/** The headers every audio response carries, for a body of `contentLength` bytes. */
function audioHeaders(contentType: string, contentLength: number): Record<string, string> {
  return {
    'Content-Type': contentType,
    'Accept-Ranges': 'bytes',
    'Content-Length': String(contentLength),
    'Cache-Control': AUDIO_CACHE_CONTROL,
    'Content-Disposition': 'inline',
  }
}

const logger = new Logger('AdminTracksController')

/** Operator-facing track processing pipeline. */
@ApiTags('Admin Tracks')
@AdminAuth()
@Controller({ path: 'admin/tracks', version: '1' })
export class AdminTracksController {
  constructor(
    private readonly trackList: AdminTrackListService,
    private readonly tracks: AdminTracksService,
    private readonly trackAudio: AdminTrackAudioService,
  ) {}

  /** Runs the list tracks operation. */
  @RequirePermission('tracks:read')
  @ListTracksSwagger()
  @Get('')
  list(@Query(new ZodValidationPipe(ListAdminTracksQuerySchema)) query: ListAdminTracksQueryDto) {
    return this.trackList.findAll(query)
  }

  /** Runs the CSV export operation. */
  // Declared before `:id` so `export.csv` is not read as an id. The service writes the one audit
  // row, because GET is not interceptor-audited.
  @RequirePermission('tracks:export')
  @ExportTracksSwagger()
  @Get('export.csv')
  async exportCsv(
    @Query(new ZodValidationPipe(ExportAdminTracksQuerySchema)) query: ExportAdminTracksQueryDto,
    @CurrentStaff() staff: AuthenticatedStaff,
    @AuditContext() auditContext: AuditContextValue,
    @Res({ passthrough: true }) res: Response,
  ): Promise<StreamableFile> {
    return sendCsvExport(
      res,
      'tracks',
      await this.trackList.exportCsv(query, staff.id, auditContext),
    )
  }

  /** Counts the published tracks still without encryption. Declared before `:id`, like the export. */
  @RequirePermission('tracks:reprocess')
  @ReencryptStatusSwagger()
  @Get('reencrypt')
  reencryptStatus() {
    return this.tracks.reencryptStatus()
  }

  /** Runs the get track operation. */
  @RequirePermission('tracks:read')
  @GetTrackSwagger()
  @Get(':id')
  getById(@Param('id', ParseUUIDPipe) id: string) {
    return this.tracks.findById(id)
  }

  /**
   * Runs the probe audio operation — headers only, no storage round-trip.
   * Declared before {@link streamAudio} so Express matches HEAD here rather than
   * falling through to the GET handler for the same path.
   */
  @RequirePermission('tracks:read')
  @ProbeTrackAudioSwagger()
  @Throttle(AUDIO_THROTTLE)
  @Head(':id/audio')
  async probeAudio(
    @Param('id', ParseUUIDPipe) id: string,
    @Query('bitrate', new ParseIntPipe({ optional: true })) bitrate: number | undefined,
    @Res() res: Response,
  ) {
    const meta = await this.trackAudio.head(id, bitrate)
    res.set(audioHeaders(meta.contentType, meta.fileSize))
    res.status(HttpStatus.OK).send()
  }

  /** Runs the stream audio operation. */
  @RequirePermission('tracks:read')
  @StreamTrackAudioSwagger()
  @Throttle(AUDIO_THROTTLE)
  @Get(':id/audio')
  async streamAudio(
    @Param('id', ParseUUIDPipe) id: string,
    @Query('bitrate', new ParseIntPipe({ optional: true })) bitrate: number | undefined,
    @Req() req: Request,
    @Res() res: Response,
  ) {
    let audio: Awaited<ReturnType<AdminTrackAudioService['stream']>>
    try {
      audio = await this.trackAudio.stream(id, bitrate, req.headers.range)
    } catch (error) {
      if (error instanceof UnsatisfiableRangeError) {
        res.set({ 'Accept-Ranges': 'bytes', 'Content-Range': `bytes */${error.fileSize}` })
        res.status(HttpStatus.REQUESTED_RANGE_NOT_SATISFIABLE).send()
        return
      }
      throw error
    }

    res.status(audio.isPartial ? HttpStatus.PARTIAL_CONTENT : HttpStatus.OK)
    res.set({
      ...audioHeaders(audio.contentType, audio.contentLength),
      ...(audio.isPartial
        ? { 'Content-Range': `bytes ${audio.start}-${audio.end}/${audio.fileSize}` }
        : {}),
    })

    pipeToResponse(audio.stream, res, logger, `Audio for track ${id}`)
  }

  /** Runs the list processing attempts operation. */
  @RequirePermission('tracks:read')
  @ListTrackProcessingAttemptsSwagger()
  @Get(':id/processing-attempts')
  listProcessingAttempts(
    @Param('id', ParseUUIDPipe) id: string,
    @Query(new ZodValidationPipe(ListProcessingAttemptsQuerySchema))
    query: ListProcessingAttemptsQueryDto,
  ) {
    return this.tracks.findProcessingAttempts(id, query)
  }

  /** Runs the reprocess operation. */
  @RequirePermission('tracks:reprocess')
  @ReprocessTrackSwagger()
  @HttpCode(HttpStatus.OK)
  @Post(':id/reprocess')
  reprocess(@Param('id', ParseUUIDPipe) id: string) {
    return this.tracks.reprocess(id)
  }

  /** Runs the soft-delete (take-down) operation. */
  @RequirePermission('tracks:delete')
  @DeleteTrackSwagger()
  @Delete(':id')
  remove(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentStaff() staff: AuthenticatedStaff,
    @Body(new ZodValidationPipe(TakeDownReasonSchema.optional())) body: TakeDownReasonDto = {},
    @AuditContext() auditContext: AuditContextValue = {},
  ) {
    return this.tracks.softDelete(id, staff.id, body.reason, auditContext)
  }

  /** Queues a batch of re-encryptions that keep each track published (ADR-0077, #744). */
  @RequirePermission('tracks:reprocess')
  @ReencryptTracksSwagger()
  @HttpCode(HttpStatus.OK)
  @Post('reencrypt')
  reencrypt(@Body(new ZodValidationPipe(ReencryptTracksSchema)) body: ReencryptTracksDto) {
    return this.tracks.reencrypt(body.limit)
  }

  /** Runs the batch take-down operation. `@SkipAudit` because each take-down audits itself. */
  @RequirePermission('tracks:delete')
  @TakeDownTracksBatchSwagger()
  @SkipAudit()
  @HttpCode(HttpStatus.OK)
  @Post('batch/take-down')
  takeDownMany(
    @Body(new ZodValidationPipe(BatchIdsSchema)) body: BatchIdsDto,
    @CurrentStaff() staff: AuthenticatedStaff,
    @AuditContext() auditContext: AuditContextValue = {},
  ) {
    return this.tracks.softDeleteMany(body.ids, staff.id, auditContext)
  }

  /** Runs the restore operation. */
  @RequirePermission('tracks:restore')
  @RestoreTrackSwagger()
  @HttpCode(HttpStatus.OK)
  @Post(':id/restore')
  restore(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentStaff() staff: AuthenticatedStaff,
    @Body(new ZodValidationPipe(TakeDownReasonSchema.optional())) body: TakeDownReasonDto = {},
    @AuditContext() auditContext: AuditContextValue = {},
  ) {
    return this.tracks.restore(id, staff.id, body.reason, auditContext)
  }
}
