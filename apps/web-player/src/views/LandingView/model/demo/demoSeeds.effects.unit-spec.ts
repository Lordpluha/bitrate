import { apiQueryKeys } from '@shared/api/queryKeys'
import { QueryClient } from '@tanstack/react-query'
import { describe, expect, it } from 'vitest'
import { DEMO_ARTISTS, DEMO_TRACK_LIST } from './demoData'
import { DEMO_EFFECTS } from './demoSeeds'

const LIKE = 'post /api/v1/tracks/{id}/like'
const UNLIKE = 'delete /api/v1/tracks/{id}/like'
const FOLLOW = 'post /api/v1/artists/{id}/follow'
const UNFOLLOW = 'delete /api/v1/artists/{id}/follow'

type ApplyInput = {
  effect: string
  variables: unknown
  client?: QueryClient
}

const apply = ({
  effect,
  variables,
  client = new QueryClient(),
}: ApplyInput) => {
  DEMO_EFFECTS[effect]?.({ client, variables })
  return client
}

const withId = (id: unknown) => ({ params: { path: { id } } })

type IdsAtInput = { client: QueryClient; key: readonly unknown[] }

const idsAt = ({ client, key }: IdsAtInput) =>
  client.getQueryData<{ id: string }[]>(key)?.map((item) => item.id)

const track = (id: string) => DEMO_TRACK_LIST.find((item) => item.id === id)
const artist = (id: string) => DEMO_ARTISTS.find((item) => item.id === id)

describe('DEMO_EFFECTS likes', () => {
  it('likes a track by putting it first in the liked list', () => {
    const client = new QueryClient()
    client.setQueryData(apiQueryKeys.tracks.likedAll, [track('demo-t1')])
    apply({ client, effect: LIKE, variables: withId('demo-t3') })
    expect(client.getQueryData(apiQueryKeys.tracks.likedAll)).toEqual([
      track('demo-t3'),
      track('demo-t1'),
    ])
  })

  it('likes into an empty cache and never duplicates a liked track', () => {
    const client = apply({ effect: LIKE, variables: withId('demo-t3') })
    expect(idsAt({ client, key: apiQueryKeys.tracks.likedAll })).toEqual([
      'demo-t3',
    ])
    apply({ client, effect: LIKE, variables: withId('demo-t3') })
    expect(idsAt({ client, key: apiQueryKeys.tracks.likedAll })).toEqual([
      'demo-t3',
    ])
  })

  it('unlikes a track by removing only it', () => {
    const client = new QueryClient()
    client.setQueryData(apiQueryKeys.tracks.likedAll, [
      track('demo-t1'),
      track('demo-t2'),
    ])
    apply({ client, effect: UNLIKE, variables: withId('demo-t1') })
    expect(idsAt({ client, key: apiQueryKeys.tracks.likedAll })).toEqual([
      'demo-t2',
    ])
  })

  it('unlikes from an empty cache into an empty list', () => {
    const client = apply({ effect: UNLIKE, variables: withId('demo-t1') })
    expect(client.getQueryData(apiQueryKeys.tracks.likedAll)).toEqual([])
  })
})

describe('DEMO_EFFECTS follows', () => {
  it('follows an artist by putting it first in the following list', () => {
    const client = new QueryClient()
    client.setQueryData(apiQueryKeys.artists.following, [artist('ar1')])
    apply({ client, effect: FOLLOW, variables: withId('ar3') })
    expect(client.getQueryData(apiQueryKeys.artists.following)).toEqual([
      artist('ar3'),
      artist('ar1'),
    ])
  })

  it('unfollows an artist by removing only it', () => {
    const client = new QueryClient()
    client.setQueryData(apiQueryKeys.artists.following, [
      artist('ar1'),
      artist('ar2'),
    ])
    apply({ client, effect: UNFOLLOW, variables: withId('ar2') })
    expect(idsAt({ client, key: apiQueryKeys.artists.following })).toEqual([
      'ar1',
    ])
  })

  it('drops an id the demo library does not know', () => {
    const client = new QueryClient()
    client.setQueryData(apiQueryKeys.artists.following, [artist('ar1')])
    apply({ client, effect: FOLLOW, variables: withId('nobody') })
    expect(idsAt({ client, key: apiQueryKeys.artists.following })).toEqual([
      'ar1',
    ])
  })
})

describe('DEMO_EFFECTS without a path id', () => {
  const malformed: readonly unknown[] = [
    null,
    'demo-t1',
    {},
    { params: null },
    { params: 'demo-t1' },
    { params: {} },
    { params: { path: null } },
    { params: { path: 'demo-t1' } },
    { params: { path: {} } },
    withId(3),
    withId(''),
  ]

  it.each(malformed)('leaves the cache untouched for %j', (variables) => {
    for (const effect of [LIKE, UNLIKE, FOLLOW, UNFOLLOW]) {
      const client = apply({ effect, variables })
      expect(client.getQueryData(apiQueryKeys.tracks.likedAll)).toBeUndefined()
      expect(
        client.getQueryData(apiQueryKeys.artists.following),
      ).toBeUndefined()
    }
  })
})
