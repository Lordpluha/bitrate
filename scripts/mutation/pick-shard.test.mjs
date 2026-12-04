import assert from 'node:assert/strict'
import { test } from 'node:test'
import { pickShard } from './pick-shard.mjs'

test('covers every file exactly once across the shards', () => {
  const files = ['a', 'b', 'c', 'd', 'e']
  const shards = [1, 2, 3].map((index) => pickShard(files, { index, total: 3 }))

  assert.deepEqual(shards.flat().sort(), files)
})

test('keeps a file in its shard when other files are added, so its cached result is reused', () => {
  const files = ['src/a.ts', 'src/b.ts', 'src/c.ts']
  const shard = { index: 1, total: 2 }
  const before = pickShard(files, shard)
  const after = pickShard(['src/0-new.ts', ...files], shard)

  assert.deepEqual(
    after.filter((file) => files.includes(file)),
    before,
  )
})
