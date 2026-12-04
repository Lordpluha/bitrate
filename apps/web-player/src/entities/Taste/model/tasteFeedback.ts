type NotInterested = {
  feedback: 'notInterested'
  kind: 'artists' | 'tracks'
}

type TasteExclusion = {
  feedback: 'exclusion'
  kind: 'albums' | 'playlists' | 'tracks'
}

/** What a listener says about an item, so that recommendations can follow it. */
export type TasteFeedback = (NotInterested | TasteExclusion) & {
  id: string
  /** Takes the same feedback back. */
  isUndo?: boolean
}
