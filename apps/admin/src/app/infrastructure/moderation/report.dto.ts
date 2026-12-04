import type { ApiPaths, ApiSchemas } from '@bitrate/contracts/admin'
import * as z from 'zod'
import { contractEnum } from '../http/contract-union'

/** The union as the API declares it. The domain declares its own; the mapper joins them. */
export type WireModerationStatus = ApiSchemas['AdminModerationReportEntity']['status']

/** See `WireArtistSortField` — read from the operation, not an entity field. */
export type WireModerationSortField = NonNullable<
  ApiPaths['/api/v1/admin/moderation/reports']['get']['parameters']['query']
>['sort']

/** The `entityType` filter's own union, read from the operation directly. */
export type WireModerationEntityType = NonNullable<
  ApiPaths['/api/v1/admin/moderation/reports']['get']['parameters']['query']
>['entityType']

const moderationStatusDto = contractEnum<WireModerationStatus>()([
  'OPEN',
  'REVIEWING',
  'RESOLVED',
  'REJECTED',
])

type ContractReport = Pick<
  ApiSchemas['AdminModerationReportEntity'],
  | 'id'
  | 'reporterId'
  | 'entityType'
  | 'entityId'
  | 'reason'
  | 'details'
  | 'status'
  | 'resolvedAt'
  | 'createdAt'
>

export const reportDto = z.object({
  id: z.uuid(),
  reporterId: z.uuid().nullable(),
  entityType: z.string(),
  entityId: z.uuid(),
  reason: z.string(),
  details: z.string().nullable(),
  status: moderationStatusDto,
  resolvedAt: z.iso.datetime().nullable(),
  createdAt: z.iso.datetime(),
}) satisfies z.ZodType<ContractReport>

export type ReportDto = z.infer<typeof reportDto>

type ContractReportPage = Omit<ApiSchemas['PaginatedReportsEntity'], 'data'> & {
  data: ContractReport[]
}

export const reportPageDto = z.object({
  data: z.array(reportDto),
  total: z.number().int(),
  page: z.number().int(),
  limit: z.number().int(),
}) satisfies z.ZodType<ContractReportPage>

type ContractSubject = Pick<
  ApiSchemas['ModerationSubjectEntity'],
  'kind' | 'id' | 'title' | 'deletedAt'
>

const subjectDto = z.object({
  kind: z.string(),
  id: z.string(),
  title: z.string(),
  deletedAt: z.iso.datetime().nullable(),
}) satisfies z.ZodType<ContractSubject>

export type SubjectDto = z.infer<typeof subjectDto>

/**
 * `siblingReports` is typed against the *full* `AdminModerationReportEntity` on the contract
 * (not the `Pick` `reportDto` narrows to for the list/PATCH responses), so it carries `updatedAt`
 * — a field this panel otherwise has no use for and does not map into the domain.
 */
const siblingReportDto = reportDto.extend({ updatedAt: z.iso.datetime() }) satisfies z.ZodType<
  ApiSchemas['AdminModerationReportEntity']
>

type ContractReportDetail = Pick<
  ApiSchemas['AdminModerationReportDetailEntity'],
  | 'id'
  | 'reporterId'
  | 'entityType'
  | 'entityId'
  | 'reason'
  | 'details'
  | 'status'
  | 'resolvedAt'
  | 'createdAt'
  | 'siblingReports'
> & { subject: ContractSubject | null }

export const reportDetailDto = z.object({
  id: z.uuid(),
  reporterId: z.uuid().nullable(),
  entityType: z.string(),
  entityId: z.uuid(),
  reason: z.string(),
  details: z.string().nullable(),
  status: moderationStatusDto,
  resolvedAt: z.iso.datetime().nullable(),
  createdAt: z.iso.datetime(),
  subject: subjectDto.nullable(),
  siblingReports: z.array(siblingReportDto),
}) satisfies z.ZodType<ContractReportDetail>

export type ReportDetailDto = z.infer<typeof reportDetailDto>
