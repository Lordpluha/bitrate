type ToggleWithinInput = {
  id: string
  ids: readonly string[]
  max: number
}

/** Adds or removes `id`; adding past `max` changes nothing. */
export const toggleWithin = ({ id, ids, max }: ToggleWithinInput) => {
  if (ids.includes(id)) return ids.filter((picked) => picked !== id)
  if (ids.length >= max) return [...ids]
  return [...ids, id]
}
