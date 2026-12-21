import { describe, expect, it } from 'vitest'
import { API_BASE_URL } from '../http/api.config'
import type { ChangeRequestDto, ChangeRowDto } from './release-change.dto'
import { toReleaseChangeRequestDetail, toReleaseChangeRequestRow } from './release-change.mapper'

const REQUEST_ID = '3f2504e0-4f89-41d3-9a0c-0305e82c3301'
const RELEASE_ID = '3f2504e0-4f89-41d3-9a0c-0305e82c3302'
const ARTIST_ID = '3f2504e0-4f89-41d3-9a0c-0305e82c3303'
const CHANGE_ID = '3f2504e0-4f89-41d3-9a0c-0305e82c3305'
const RECORDING_ID = '3f2504e0-4f89-41d3-9a0c-0305e82c3306'
const coverUrl = (file: string) => `${API_BASE_URL}/static/releases/covers/${file}`

const ROW: ChangeRowDto = {
  id: REQUEST_ID,
  releaseId: RELEASE_ID,
  releaseTitle: 'Night Drive',
  releaseCover: 'cover.jpg',
  artistUsername: 'artist',
  changeCount: 2,
  pendingCount: 1,
  createdAt: '2026-09-14T12:00:00.000Z',
  closedAt: '2026-09-16T12:00:00.000Z',
}

type WireChange = ChangeRequestDto['changes'][number]

const TITLE_CHANGE: WireChange = {
  id: CHANGE_ID,
  requestId: REQUEST_ID,
  field: 'RECORDING_TITLE',
  recordingId: RECORDING_ID,
  previousValue: 'Intr',
  proposedValue: 'Intro',
  status: 'APPROVED',
  reason: 'Typo',
  decidedAt: '2026-09-15T12:00:00.000Z',
  createdAt: '2026-09-14T12:00:00.000Z',
  reviewerUsername: 'moderator',
}

const detailDto = (changes: WireChange[]): ChangeRequestDto => ({
  id: REQUEST_ID,
  releaseId: RELEASE_ID,
  message: 'Fix the titles',
  closedAt: null,
  createdAt: '2026-09-14T12:00:00.000Z',
  release: {
    id: RELEASE_ID,
    title: 'Night Drive',
    cover: 'cover.jpg',
    status: 'RELEASED',
    unpublishedBy: null,
    artistId: ARTIST_ID,
    artistUsername: 'artist',
  },
  changes,
})

describe('toReleaseChangeRequestRow', () => {
  it('maps a row with its cover URL and dates', () => {
    expect(toReleaseChangeRequestRow(ROW)).toEqual({
      id: REQUEST_ID,
      releaseId: RELEASE_ID,
      releaseTitle: 'Night Drive',
      releaseCoverUrl: coverUrl('cover.jpg'),
      artistUsername: 'artist',
      changeCount: 2,
      pendingCount: 1,
      createdAt: new Date('2026-09-14T12:00:00.000Z'),
      closedAt: new Date('2026-09-16T12:00:00.000Z'),
    })
  })

  it('keeps an open request without a closing date', () => {
    expect(toReleaseChangeRequestRow({ ...ROW, closedAt: null }).closedAt).toBeNull()
  })
})

describe('toReleaseChangeRequestDetail', () => {
  it('maps the request, its release and each change', () => {
    expect(toReleaseChangeRequestDetail(detailDto([TITLE_CHANGE]))).toEqual({
      id: REQUEST_ID,
      message: 'Fix the titles',
      createdAt: new Date('2026-09-14T12:00:00.000Z'),
      closedAt: null,
      release: {
        id: RELEASE_ID,
        title: 'Night Drive',
        coverUrl: coverUrl('cover.jpg'),
        status: 'RELEASED',
        artistId: ARTIST_ID,
        artistUsername: 'artist',
      },
      changes: [
        {
          id: CHANGE_ID,
          field: 'RECORDING_TITLE',
          recordingId: RECORDING_ID,
          previousValue: 'Intr',
          proposedValue: 'Intro',
          status: 'APPROVED',
          reason: 'Typo',
          decidedAt: new Date('2026-09-15T12:00:00.000Z'),
          reviewerUsername: 'moderator',
        },
      ],
    })
  })

  it('reads a closed request and an undecided change', () => {
    const detail = toReleaseChangeRequestDetail({
      ...detailDto([{ ...TITLE_CHANGE, decidedAt: null }]),
      closedAt: '2026-09-16T12:00:00.000Z',
    })

    expect(detail.closedAt).toEqual(new Date('2026-09-16T12:00:00.000Z'))
    expect(detail.changes[0]?.decidedAt).toBeNull()
  })

  it('turns cover values into image URLs but leaves text values untouched', () => {
    const cover: WireChange = {
      ...TITLE_CHANGE,
      field: 'RELEASE_COVER',
      recordingId: null,
      previousValue: 'old.jpg',
      proposedValue: 'https://cdn.example.com/signed/new.jpg',
    }
    const title: WireChange = { ...TITLE_CHANGE, previousValue: 'old.jpg', proposedValue: 'x.jpg' }

    const [coverChange, titleChange] = toReleaseChangeRequestDetail(
      detailDto([cover, title]),
    ).changes

    expect(coverChange?.previousValue).toBe(coverUrl('old.jpg'))
    expect(coverChange?.proposedValue).toBe('https://cdn.example.com/signed/new.jpg')
    expect(titleChange?.previousValue).toBe('old.jpg')
    expect(titleChange?.proposedValue).toBe('x.jpg')
  })
})
