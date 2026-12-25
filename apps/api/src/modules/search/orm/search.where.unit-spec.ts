import { describe, expect, it } from '@jest/globals'
import type { Prisma } from '@prisma/client'
import { albumWhere, artistWhere, playlistWhere, trackWhere } from './search.where'

/** The SQL text of a fragment, with whitespace collapsed for readable assertions. */
const text = (sql: Prisma.Sql) => sql.sql.replace(/\s+/g, ' ')

describe('artistWhere', () => {
  it('matches the query by similarity and containment, with no extra filters', () => {
    const sql = artistWhere('nova', {})

    expect(text(sql)).toContain('a."deletedAt" IS NULL')
    expect(sql.values).toEqual(['nova', '%nova%'])
    expect(text(sql)).not.toContain('Genre')
  })

  it('narrows by artist name and genre through the artist join table', () => {
    const sql = artistWhere('nova', { artist: 'kid', genre: 'house' })

    expect(text(sql)).toContain('AND a.username ILIKE')
    expect(text(sql)).toContain('"ArtistGenre"')
    expect(text(sql)).toContain('j."artistId" = a.id')
    expect(sql.values).toEqual(['nova', '%nova%', '%kid%', 'house', 'house'])
  })
})

describe('albumWhere', () => {
  it('keeps only published, live albums and adds nothing for empty filters', () => {
    const sql = albumWhere('blue', {})

    expect(text(sql)).toContain('al."publishedAt" IS NOT NULL')
    expect(text(sql)).not.toContain('EXTRACT')
    expect(sql.values).toEqual(['blue', '%blue%'])
  })

  it('narrows by release year, artist and genre through the album join table', () => {
    const sql = albumWhere('blue', { year: 2024, artist: 'kid', genre: 'jazz' })

    expect(text(sql)).toContain('EXTRACT(YEAR FROM al."releaseDate")')
    expect(text(sql)).toContain('"AlbumGenre"')
    expect(text(sql)).toContain('j."albumId" = al.id')
    expect(sql.values).toEqual(['blue', '%blue%', 2024, '%kid%', 'jazz', 'jazz'])
  })
})

describe('playlistWhere', () => {
  it('matches only public, live playlists by title', () => {
    const sql = playlistWhere('chill')

    expect(text(sql)).toContain('p."isPublic" = true')
    expect(text(sql)).toContain('p.title ILIKE')
    expect(sql.values).toEqual(['chill', '%chill%'])
  })
})

describe('trackWhere', () => {
  it('narrows by year, artist and genre through the track join table', () => {
    const sql = trackWhere('rain', { year: 2020, artist: 'kid', genre: 'ambient' })

    expect(text(sql)).toContain('EXTRACT(YEAR FROM t."releaseDate")')
    expect(text(sql)).toContain('"TrackGenre"')
    expect(text(sql)).toContain('j."trackId" = t.id')
    expect(sql.values).toEqual(expect.arrayContaining(['rain', '%rain%', 2020, '%kid%', 'ambient']))
  })

  it('adds no genre, year or artist fragments when unfiltered', () => {
    const sql = trackWhere('rain', {})

    expect(text(sql)).not.toContain('Genre')
    expect(text(sql)).not.toContain('EXTRACT')
    expect(sql.values).not.toContain(undefined)
  })
})
