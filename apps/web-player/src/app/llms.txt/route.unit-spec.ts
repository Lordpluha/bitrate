import { LEGAL_DOCUMENTS } from '@shared/legal'
import { toAbsoluteUrl } from '@shared/seo'
import { describe, expect, it } from 'vitest'
import { GET } from './route'

describe('GET /llms.txt', () => {
  it('serves plain UTF-8 text', () => {
    expect(GET().headers.get('Content-Type')).toBe('text/plain; charset=utf-8')
  })

  it('links every published legal document and no draft', async () => {
    const body = await GET().text()
    const published = LEGAL_DOCUMENTS.filter(({ draft }) => !draft)
    const drafts = LEGAL_DOCUMENTS.filter(({ draft }) => draft)

    expect(published.length).toBeGreaterThan(0)
    expect(drafts.length).toBeGreaterThan(0)
    for (const { slug, title } of published) {
      expect(body).toContain(`- [${title}](${toAbsoluteUrl(`/legal/${slug}`)})`)
    }
    for (const { slug } of drafts) {
      expect(body).not.toContain(toAbsoluteUrl(`/legal/${slug}`))
    }
  })

  it('lists the legal links one per line under their heading', async () => {
    const body = await GET().text()
    const legal = body.split('## Legal\n\n')[1]?.split('\n\n')[0] ?? ''
    const lines = legal.split('\n')

    expect(lines).toHaveLength(
      LEGAL_DOCUMENTS.filter(({ draft }) => !draft).length,
    )
    for (const line of lines) expect(line).toMatch(/^- \[.+\]\(http.+\)$/)
  })

  it('links the landing in every language', async () => {
    const body = await GET().text()

    expect(body).toContain(`[Polish](${toAbsoluteUrl('/pl')})`)
    expect(body).toContain(`[Ukrainian](${toAbsoluteUrl('/uk')})`)
  })
})
