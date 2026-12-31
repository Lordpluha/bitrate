import { describe, expect, it } from 'vitest'
import { activeLineIndex, parseLyrics } from './parseLyrics'

describe('parseLyrics', () => {
  it('reads timed LRC lines in time order and drops metadata tags', () => {
    const lyrics = parseLyrics(
      '[ar:Nova]\n[00:12.50]we keep the volume low,\n[00:05.00]Streetlights fade to violet,\n',
    )
    expect(lyrics).toEqual({
      timed: true,
      lines: [
        { time: 5, text: 'Streetlights fade to violet,' },
        { time: 12.5, text: 'we keep the volume low,' },
      ],
    })
  })

  it('repeats a line that carries several timestamps', () => {
    expect(parseLyrics('[00:01.00][00:30.00]Chorus').lines).toEqual([
      { time: 1, text: 'Chorus' },
      { time: 30, text: 'Chorus' },
    ])
  })

  it('keeps plain lyrics as untimed lines, without blank edges', () => {
    expect(parseLyrics('\nFirst line\n\nSecond line\n')).toEqual({
      timed: false,
      lines: [
        { time: null, text: 'First line' },
        { time: null, text: '' },
        { time: null, text: 'Second line' },
      ],
    })
  })
})

describe('activeLineIndex', () => {
  const { lines } = parseLyrics('[00:05.00]a\n[00:10.00]b\n[00:20.00]c')

  it('is -1 before the first line', () => {
    expect(activeLineIndex(lines, 2)).toBe(-1)
  })

  it('is the last line that has started', () => {
    expect(activeLineIndex(lines, 10)).toBe(1)
    expect(activeLineIndex(lines, 19.9)).toBe(1)
    expect(activeLineIndex(lines, 99)).toBe(2)
  })
})

describe('parseLyrics edge cases', () => {
  it('reads timestamps without fractions and counts minutes', () => {
    expect(parseLyrics('[01:07]  Hello  ').lines).toEqual([{ time: 67, text: 'Hello' }])
  })

  it('drops header tags from plain lyrics, even indented', () => {
    expect(parseLyrics('[ar:Nova]\n  [ti:Night Drive]  \nFirst\n[length:3]\nLast').lines).toEqual([
      { time: null, text: 'First' },
      { time: null, text: 'Last' },
    ])
  })

  it('keeps plain lines that only contain a bracket, trimmed', () => {
    expect(parseLyrics('[ar:Nova] intro\n  sung [x:y]  ').lines).toEqual([
      { time: null, text: '[ar:Nova] intro' },
      { time: null, text: 'sung [x:y]' },
    ])
  })

  it('never makes an untimed line active', () => {
    expect(activeLineIndex(parseLyrics('one\ntwo').lines, 5)).toBe(-1)
  })
})
