import { describe, expect, it } from 'vitest'
import { parseHeading } from './parse-heading.js'

describe('parseHeading', () => {
  it.each([
    ['# a', 'a'],
    ['###### a', 'a'],
    ['##\ta  ', 'a'],
    ['# a ##', 'a'],
    ['# a#', 'a#'],
    ['# C#', 'C#'],
  ])('reads %j', (line, text) => {
    expect(parseHeading(line)).toBe(text)
  })

  it.each([
    ['no marker', 'a'],
    ['an indented line', ' a'],
    ['a marker without a space', '#a'],
    ['more than six markers', '####### a'],
    ['an empty heading', '# '],
    ['only a closing run', '# ###'],
    ['only markers', '###'],
  ])('rejects %s', (_name, line) => {
    expect(parseHeading(line)).toBeUndefined()
  })
})
