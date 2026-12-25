import { faker } from '@faker-js/faker'
import { afterEach, beforeEach, describe, expect, it } from '@jest/globals'
import { FakerService } from './faker.service'

const USERNAME =
  /^(cool|amazing|epic|super|mega|ultra|pro|master|dark|light)(music|beat|rhythm|sound|voice|song|player|listener|fan|lover)([1-9]\d{0,2})$/
const PLAYLIST_TITLE =
  /^(My Favorites|Chill Vibes|Workout Mix|Road Trip|Study Music|Party Time|Morning Coffee|Late Night|Feel Good|Throwback Hits|New Discoveries|Summer Vibes|Focus Flow|Energy Boost|Relax & Unwind) ([1-9]\d?)$/
const DESCRIPTIONS = [
  'Music lover and playlist curator',
  'Always discovering new sounds',
  'Living life one song at a time',
  'Concert enthusiast',
  'Creating vibes through music',
  null,
]

describe('FakerService', () => {
  const service = new FakerService()

  beforeEach(() => {
    faker.seed(20261211)
  })

  afterEach(() => {
    faker.seed()
  })

  describe('generateUsers', () => {
    it('returns exactly `count` users, the fixed test user first', () => {
      const users = service.generateUsers(5, 'hash')

      expect(users).toHaveLength(5)
      expect(users[0]).toMatchObject({
        username: 'testuser',
        email: 'test@example.com',
        password: 'hash',
      })
    })

    it('returns only the test user for a count of one', () => {
      expect(service.generateUsers(1, 'hash').map((user) => user.username)).toEqual(['testuser'])
    })

    it('generates lowercase usernames and emails sharing the given password hash', () => {
      const generated = service.generateUsers(50, 'hash').slice(1)

      for (const user of generated) {
        expect(user.username).toMatch(USERNAME)
        expect(user.email).toBe(user.email.toLowerCase())
        expect(user.email).toContain('@')
        expect(user.password).toBe('hash')
        expect(user.emailVerifiedAt).toBeInstanceOf(Date)
        expect(DESCRIPTIONS).toContain(user.description)
      }
      expect(generated.some((user) => /[a-z]/.test(user.email))).toBe(true)
    })
  })

  describe('generatePlaylists', () => {
    it('returns exactly `count` playlists owned by the given users', () => {
      const userIds = ['u1', 'u2', 'u3']

      const playlists = service.generatePlaylists(userIds, 20)

      expect(playlists).toHaveLength(20)
      for (const playlist of playlists) {
        expect(userIds).toContain(playlist.userId)
        expect(playlist.title).toMatch(PLAYLIST_TITLE)
        expect(playlist.cover).toContain('/800/800')
        expect(typeof playlist.description).toBe('string')
      }
    })

    it('returns no playlists for a count of zero', () => {
      expect(service.generatePlaylists(['u1'], 0)).toEqual([])
    })

    it('makes roughly seven in ten playlists public', () => {
      const playlists = service.generatePlaylists(['u1'], 2000)
      const publicShare = playlists.filter((playlist) => playlist.isPublic).length / 2000

      expect(publicShare).toBeGreaterThan(0.64)
      expect(publicShare).toBeLessThan(0.76)
    })
  })
})
