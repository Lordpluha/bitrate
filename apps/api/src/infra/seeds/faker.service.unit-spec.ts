import { beforeEach, describe, expect, it, jest } from '@jest/globals'
import { FakerService } from './faker.service'

// `@faker-js/faker` v10 is ESM-only and the unit suite runs as CommonJS, so the members the
// service uses are replaced with deterministic fakes whose calls the assertions inspect.
jest.mock('@faker-js/faker', () => ({
  faker: {
    helpers: { arrayElement: jest.fn() },
    number: { int: jest.fn() },
    internet: { email: jest.fn() },
    image: { avatar: jest.fn(), url: jest.fn() },
    datatype: { boolean: jest.fn() },
    lorem: { sentence: jest.fn() },
  },
}))

interface FakerMock {
  faker: {
    helpers: { arrayElement: jest.Mock<(items: readonly unknown[]) => unknown> }
    number: { int: jest.Mock<(options: { min: number; max: number }) => number> }
    internet: { email: jest.Mock<() => string> }
    image: {
      avatar: jest.Mock<() => string>
      url: jest.Mock<(options: { width: number; height: number }) => string>
    }
    datatype: { boolean: jest.Mock<(options: { probability: number }) => boolean> }
    lorem: { sentence: jest.Mock<() => string> }
  }
}

const { faker } = jest.requireMock<FakerMock>('@faker-js/faker')

const ADJECTIVES = [
  'Cool',
  'Amazing',
  'Epic',
  'Super',
  'Mega',
  'Ultra',
  'Pro',
  'Master',
  'Dark',
  'Light',
]
const NOUNS = [
  'Music',
  'Beat',
  'Rhythm',
  'Sound',
  'Voice',
  'Song',
  'Player',
  'Listener',
  'Fan',
  'Lover',
]
const DESCRIPTIONS = [
  'Music lover and playlist curator',
  'Always discovering new sounds',
  'Living life one song at a time',
  'Concert enthusiast',
  'Creating vibes through music',
  null,
  null,
]
const PLAYLIST_TITLES = [
  'My Favorites',
  'Chill Vibes',
  'Workout Mix',
  'Road Trip',
  'Study Music',
  'Party Time',
  'Morning Coffee',
  'Late Night',
  'Feel Good',
  'Throwback Hits',
  'New Discoveries',
  'Summer Vibes',
  'Focus Flow',
  'Energy Boost',
  'Relax & Unwind',
]

describe('FakerService', () => {
  const service = new FakerService()

  beforeEach(() => {
    jest.clearAllMocks()
    faker.helpers.arrayElement.mockImplementation((items) => items[0])
    faker.number.int.mockImplementation((options) => options.max)
    faker.internet.email.mockReturnValue('Fan.Name@Example.COM')
    faker.image.avatar.mockReturnValue('https://avatars.example/1.png')
    faker.image.url.mockReturnValue('https://images.example/800/800')
    faker.datatype.boolean.mockReturnValue(true)
    faker.lorem.sentence.mockReturnValue('Lorem ipsum.')
  })

  describe('generateUsers', () => {
    it('returns exactly `count` users, the fixed test user first', () => {
      const users = service.generateUsers(5, 'hash')

      expect(users).toHaveLength(5)
      expect(users[0]).toMatchObject({
        username: 'testuser',
        email: 'test@example.com',
        password: 'hash',
        avatar: 'https://i.pravatar.cc/150?img=1',
        description: 'Test user for automated testing',
      })
      expect(users[0]?.emailVerifiedAt).toBeInstanceOf(Date)
      expect(users[0]?.updatedAt).toBeInstanceOf(Date)
    })

    it('returns only the test user for a count of one, without asking faker', () => {
      expect(service.generateUsers(1, 'hash').map((user) => user.username)).toEqual(['testuser'])
      expect(faker.internet.email).not.toHaveBeenCalled()
    })

    it('builds lowercase usernames and emails sharing the given password hash', () => {
      const [, generated] = service.generateUsers(2, 'hash')

      expect(generated).toEqual({
        username: 'coolmusic999',
        email: 'fan.name@example.com',
        password: 'hash',
        avatar: 'https://avatars.example/1.png',
        description: 'Music lover and playlist curator',
        emailVerifiedAt: expect.any(Date),
        updatedAt: expect.any(Date),
      })
    })

    it('draws username parts and descriptions from the fixed word lists', () => {
      service.generateUsers(2, 'hash')

      expect(faker.helpers.arrayElement.mock.calls.map(([items]) => items)).toEqual([
        ADJECTIVES,
        NOUNS,
        DESCRIPTIONS,
      ])
      expect(faker.number.int).toHaveBeenCalledWith({ min: 1, max: 999 })
    })

    it('can leave the description empty', () => {
      faker.helpers.arrayElement.mockImplementation((items) => items[items.length - 1])

      expect(service.generateUsers(2, 'hash')[1]).toMatchObject({
        username: 'lightlover999',
        description: null,
      })
    })
  })

  describe('generatePlaylists', () => {
    it('returns exactly `count` playlists owned by a picked user', () => {
      faker.datatype.boolean.mockReturnValueOnce(true).mockReturnValueOnce(false)

      const playlists = service.generatePlaylists(['u1', 'u2', 'u3'], 2)

      expect(playlists).toEqual([
        {
          title: 'My Favorites 99',
          cover: 'https://images.example/800/800',
          description: 'Lorem ipsum.',
          isPublic: true,
          userId: 'u1',
        },
        expect.objectContaining({ isPublic: false, userId: 'u1' }),
      ])
    })

    it('asks faker for users, titles, a 800×800 cover and a 70% public chance', () => {
      service.generatePlaylists(['u1', 'u2'], 1)

      expect(faker.helpers.arrayElement.mock.calls.map(([items]) => items)).toEqual([
        ['u1', 'u2'],
        PLAYLIST_TITLES,
      ])
      expect(faker.number.int).toHaveBeenCalledWith({ min: 1, max: 99 })
      expect(faker.image.url).toHaveBeenCalledWith({ width: 800, height: 800 })
      expect(faker.datatype.boolean).toHaveBeenCalledWith({ probability: 0.7 })
    })

    it('returns no playlists for a count of zero', () => {
      expect(service.generatePlaylists(['u1'], 0)).toEqual([])
      expect(faker.helpers.arrayElement).not.toHaveBeenCalled()
    })
  })
})
