import { afterEach, describe, expect, it } from 'vitest'
import { writeSceneHash } from './writeSceneHash'

afterEach(() => {
  history.replaceState(null, '', '/')
})

describe('writeSceneHash', () => {
  it('puts the scene in the address hash', () => {
    writeSceneHash('team')
    expect(location.hash).toBe('#team')
  })

  it('keeps the router state of the current entry', () => {
    const state = { __NA: true, key: 'router' }
    history.replaceState(state, '', '/')
    const length = history.length
    writeSceneHash('rules')
    expect(history.state).toEqual(state)
    expect(history.length).toBe(length)
  })
})
