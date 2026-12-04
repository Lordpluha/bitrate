import { createHash } from 'node:crypto'

const bucketOf = (file, total) => createHash('sha1').update(file).digest().readUInt32BE(0) % total

/** Files of one shard (1-based), by name hash: adding a file never moves the others. */
export const pickShard = (files, { index, total }) =>
  files.filter((file) => bucketOf(file, total) === index - 1)
