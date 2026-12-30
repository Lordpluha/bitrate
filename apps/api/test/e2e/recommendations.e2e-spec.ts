import { randomUUID } from 'node:crypto'
import type { PrismaService } from '@infra/prisma/prisma.service'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from '@jest/globals'
import { TrackSimilarityService } from '@modules/recommendations/similarity/track-similarity.service'
import type { INestApplication } from '@nestjs/common'
import request from 'supertest'
import { resetDatabase } from '../helpers/db'
import { closeE2eApp, createE2eApp, makeRunId, registerAndLogin } from './e2e-app'

const LISTENED_MS = 180_000

type FeedTrack = { id: string; reason: { kind: string; trackId?: string; genreId?: string } }

describe('Co-listening recommendations (e2e)', () => {
  let app: INestApplication
  let prisma: PrismaService

  beforeAll(async () => {
    const setup = await createE2eApp()
    app = setup.app
    prisma = setup.prisma
  })

  afterAll(async () => closeE2eApp(app))

  beforeEach(async () => resetDatabase(prisma))

  /** A published track by its own artist. */
  const createTrack = async (title: string) => {
    const name = `${title}_${makeRunId()}`
    const artist = await prisma.artist.create({
      data: { email: `${name}@example.com`, username: name, emailVerifiedAt: new Date() },
    })
    return prisma.track.create({
      data: {
        title,
        audioUrl: 'storage/test.opus',
        artistId: artist.id,
        duration: LISTENED_MS / 1000,
        processingStatus: 'READY',
        publishedAt: new Date(Date.now() - 60_000),
      },
    })
  }

  /** A finished play, as the player reports it. */
  const reportPlay = (cookies: string[], trackId: string) =>
    request(app.getHttpServer())
      .post('/me/playback-events')
      .set('Cookie', cookies)
      .send({
        clientPlayId: randomUUID(),
        trackId,
        startedAt: new Date(Date.now() - LISTENED_MS).toISOString(),
        endedAt: new Date().toISOString(),
        listenedMs: LISTENED_MS,
        endReason: 'COMPLETED',
        source: 'SEARCH',
      })

  const madeForYou = async (cookies: string[]): Promise<FeedTrack[]> => {
    const { body } = await request(app.getHttpServer())
      .get('/recommendations/feed')
      .set('Cookie', cookies)
      .expect(200)
    return body.sections.find(({ id }: { id: string }) => id === 'made-for-you').items
  }

  /** Two other listeners play `played` and `neighbour`; then the nightly job runs. */
  const seedCoListening = async () => {
    const [played, neighbour, unrelated] = await Promise.all([
      createTrack('played'),
      createTrack('neighbour'),
      createTrack('unrelated'),
    ])
    for (let i = 0; i < 2; i += 1) {
      const { cookies } = await registerAndLogin(app, 'user')
      await reportPlay(cookies, played.id).expect(200)
      await reportPlay(cookies, neighbour.id).expect(200)
    }
    await app.get(TrackSimilarityService).rebuild()
    return { played, neighbour, unrelated }
  }

  it('recommends what listeners of the same track also play, and says why', async () => {
    const { played, neighbour, unrelated } = await seedCoListening()
    const { cookies } = await registerAndLogin(app, 'user')
    await reportPlay(cookies, played.id).expect(200)

    const items = await madeForYou(cookies)

    expect(items[0]).toMatchObject({
      id: neighbour.id,
      reason: { kind: 'SIMILAR_TO_TRACK', trackId: played.id },
    })
    const ids = items.map(({ id }) => id)
    expect(ids).not.toContain(played.id)
    expect(ids).toContain(unrelated.id)
    expect(items.find(({ id }) => id === unrelated.id)?.reason.kind).not.toBe('SIMILAR_TO_TRACK')
  })

  it('serves similar tracks and related artists, and hides what is not interesting', async () => {
    const { played, neighbour } = await seedCoListening()
    const { cookies } = await registerAndLogin(app, 'user')
    const similar = () =>
      request(app.getHttpServer())
        .get(`/recommendations/tracks/${played.id}/similar`)
        .set('Cookie', cookies)
        .expect(200)

    expect((await similar()).body[0].id).toBe(neighbour.id)
    const related = await request(app.getHttpServer())
      .get(`/recommendations/related-artists/${played.artistId}`)
      .expect(200)
    expect(related.body[0].id).toBe(neighbour.artistId)

    await request(app.getHttpServer())
      .put(`/me/taste/not-interested/tracks/${neighbour.id}`)
      .set('Cookie', cookies)
      .expect(204)

    const ids = (await similar()).body.map(({ id }: FeedTrack) => id)
    expect(ids).not.toContain(neighbour.id)
    expect(ids).not.toContain(played.id)
  })

  it('gives a new listener recommendations straight after the taste picker', async () => {
    const slug = `genre-${makeRunId()}`
    const genre = await prisma.genre.create({ data: { slug, name: slug } })
    const track = await createTrack('picked')
    await createTrack('other')
    await prisma.trackGenre.create({ data: { trackId: track.id, genreId: genre.id } })
    const { cookies } = await registerAndLogin(app, 'user')
    const picker = () =>
      request(app.getHttpServer()).get('/me/taste/picker').set('Cookie', cookies).expect(200)

    expect((await picker()).body.status).toBe('PENDING')
    expect(await madeForYou(cookies)).not.toHaveLength(0)

    await request(app.getHttpServer())
      .put('/me/taste/picker')
      .set('Cookie', cookies)
      .send({ genreIds: [genre.id], artistIds: [] })
      .expect(204)

    expect((await picker()).body).toMatchObject({ status: 'DONE', pickedGenreIds: [genre.id] })
    const [first] = await madeForYou(cookies)
    expect(first).toMatchObject({
      id: track.id,
      reason: { kind: 'PICKED_GENRE', genreId: genre.id },
    })
  })
})
