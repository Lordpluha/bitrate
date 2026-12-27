import postcss from 'postcss'
import { describe, expect, it } from 'vitest'
import { scopeStyles } from './scope-styles'

const run = async (css: string) =>
  (await postcss([scopeStyles()]).process(css, { from: undefined })).css

const ROOTS = "[data-mfecp='SupportChat'], [data-support-chat], :has(> [data-support-chat])"
const SCOPE = `:where(${ROOTS}, :is(${ROOTS}) *)`

describe('scopeStyles', () => {
  it('limits utilities to the chat, also inside media queries', async () => {
    const css = await run(
      '@layer utilities { .flex { display: flex } @media (width > 1px) { .a, .b::before { top: 0 } } }',
    )

    expect(css).toContain(`${SCOPE}.flex {`)
    expect(css).toContain(`${SCOPE}.a, ${SCOPE}.b::before {`)
  })

  it('leaves nested rules and keyframes as they are', async () => {
    const css = await run(
      '@layer utilities { .x { &:hover { top: 0 } } @keyframes k { from { top: 0 } } }',
    )

    expect(css).toContain('{ &:hover {')
    expect(css).toContain('{ from {')
  })

  it('removes rules for the whole page and keeps the tokens', async () => {
    const css = await run(
      ':root.light { --c: 1 } @layer base { :focus-visible { top: 0 } } @layer theme.support-chat { :root { --c: 2 } }',
    )

    expect(css).not.toContain('.light')
    expect(css).not.toContain(':focus-visible')
    expect(css).toContain('--c: 2')
  })
})
