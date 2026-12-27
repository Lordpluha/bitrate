/** Pagination fields every paged discovery response carries. */
export const pageOf = <TRow>(data: TRow[]) => ({
  data,
  limit: 20,
  page: 2,
  total: 41,
})

/** A public user or artist as nested in discovery rows. */
export const person = { avatar: 'a.png', id: 'u1', username: 'neo' }

/** A track row as `GET /charts` returns it. */
export const trackRow = {
  artist: person,
  artistId: 'u1',
  cover: null,
  duration: 180,
  id: 't1',
  title: 'Song',
}

/** A playlist row as `GET /categories/{slug}/playlists` returns it. */
export const playlistRow = {
  _count: { tracks: 7 },
  cover: 'p.png',
  description: null,
  id: 'p1',
  title: 'Mix',
  user: person,
  userId: 'u1',
}
