import { describe, expect, it } from '@jest/globals'
import { findUngroundedClaims } from './grounding'

const claims = (text: string, facts: readonly string[] = ['Release: Afterglow']) =>
  findUngroundedClaims(text, facts).map((c) => `${c.kind}:${c.value}`)

describe('findUngroundedClaims patterns', () => {
  it.each([
    ['Our first award.', ['achievement:award']],
    ['She was nominated twice.', ['achievement:nominated']],
    ['A Grammy contender.', ['achievement:Grammy']],
    ['A sold-out tour.', ['achievement:sold-out']],
    ['A sold out tour.', ['achievement:sold out']],
    ['A No.1 hit, then No. 1 again.', ['achievement:No.1', 'achievement:No. 1']],
  ])('reports the achievement in %j', (text, expected) => {
    expect(claims(text)).toEqual(expected)
  })

  it.each([
    ['Tickets at http://tix.example/abc today', ['url:http://tix.example/abc']],
    ['Tickets at https://tix.example/abc today', ['url:https://tix.example/abc']],
    ['Visit www.tix.example/abc today', ['url:www.tix.example/abc']],
    ['Tour dates (band.fm/tour2027) soon', ['url:band.fm/tour2027']],
  ])('reports the whole link in %j', (text, expected) => {
    expect(claims(text)).toEqual(expected)
  })

  it.each([
    ['Ranked # 1 in Kyiv', ['rank:# 1']],
    ['Ranked #12 in Kyiv', ['rank:#12']],
    ['A top 10 single', ['rank:top 10']],
    ['A top  40 single', ['rank:top  40']],
  ])('reports the rank in %j', (text, expected) => {
    expect(claims(text)).toEqual(expected)
  })

  it.each([
    ['25 000 streams', ['number:25 000']],
    ['250 k plays', ['number:250 k']],
    ['5 k fans', ['number:5 k']],
    ['250 streams', ['number:250']],
    ['100 streams', ['number:100']],
  ])('reports the number in %j', (text, expected) => {
    expect(claims(text)).toEqual(expected)
  })

  it('treats 99 as wording, not a claim', () => {
    expect(claims('99 streams')).toEqual([])
  })

  it('accepts a number the context writes with other separators', () => {
    expect(claims('Already 25000 streams', ['Streams: 25,000'])).toEqual([])
  })

  it('reports a repeated claim once, whatever its case', () => {
    expect(claims('Viral, viral, VIRAL.')).toEqual(['achievement:Viral'])
    expect(claims('500 fans, then 500 fans')).toEqual(['number:500'])
  })
})
