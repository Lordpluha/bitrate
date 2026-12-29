import { describe, expect, it } from 'vitest'
import { splitLines } from './split-lines.js'

describe('splitLines', () => {
  it('drops \\n and \\r\\n terminators', () => {
    expect(splitLines('ab\r\ncd\nef\r')).toEqual(['ab', 'cd', 'ef'])
  })

  it('keeps a \\r that does not end the line', () => {
    expect(splitLines('\rab\ncd')).toEqual(['\rab', 'cd'])
  })
})
