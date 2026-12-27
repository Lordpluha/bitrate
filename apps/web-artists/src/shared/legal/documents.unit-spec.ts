import { describe, expect, it } from 'vitest'
import { LEGAL_DOCUMENTS, type LegalBlock } from './documents'

type Located = { slug: string; heading: string | null; block: LegalBlock }

const allBlocks = (): Located[] =>
  LEGAL_DOCUMENTS.flatMap((document) =>
    document.sections.flatMap((section) =>
      section.blocks.map((block) => ({
        slug: document.slug,
        heading: section.heading,
        block,
      })),
    ),
  )

const isFilled = (text: unknown): boolean =>
  typeof text === 'string' && text.trim().length > 0

/** Why a block cannot be rendered, or `null` when it can. */
const blockProblem = (block: LegalBlock): string | null => {
  switch (block.kind) {
    case 'paragraph':
    case 'note':
      return isFilled(block.text) ? null : 'empty text'
    case 'list':
      if (typeof block.ordered !== 'boolean') return 'no list style'
      return block.items.length > 0 && block.items.every(isFilled)
        ? null
        : 'empty list'
    case 'table':
      if (block.header.length === 0 || !block.header.every(isFilled))
        return 'empty header'
      if (block.rows.length === 0) return 'no rows'
      return block.rows.every(
        (row) => row.length === block.header.length && row.every(isFilled),
      )
        ? null
        : 'row does not match the header'
    default:
      return 'unknown block kind'
  }
}

describe('legal document structure', () => {
  it('gives every document a lead-in followed by headed sections', () => {
    for (const document of LEGAL_DOCUMENTS) {
      const [leadIn, ...rest] = document.sections

      expect(leadIn?.heading, document.slug).toBeNull()
      expect(rest.length, document.slug).toBeGreaterThan(0)
      for (const section of rest) {
        expect(isFilled(section.heading), document.slug).toBe(true)
      }
    }
  })

  it('opens every document with its effective date', () => {
    for (const document of LEGAL_DOCUMENTS) {
      const first = document.sections[0]?.blocks[0]

      expect(first?.kind, document.slug).toBe('paragraph')
      expect(
        first?.kind === 'paragraph' ? first.text : '',
        document.slug,
      ).toMatch(/^\*\*Effective date:\*\* /)
    }
  })

  it('never renders a section without content', () => {
    for (const document of LEGAL_DOCUMENTS) {
      for (const section of document.sections) {
        expect(
          Array.isArray(section.blocks) && section.blocks.length > 0,
          `${document.slug} / ${section.heading}`,
        ).toBe(true)
      }
    }
  })

  it('renders every block with content', () => {
    const problems = allBlocks()
      .map(({ slug, heading, block }) => ({
        where: `${slug} / ${heading}`,
        problem: blockProblem(block),
      }))
      .filter(({ problem }) => problem !== null)

    expect(problems).toEqual([])
  })

  it('numbers only the list of what a copyright notice must contain', () => {
    const numbered = allBlocks()
      .filter(({ block }) => block.kind === 'list' && block.ordered)
      .map(({ slug, heading }) => ({ slug, heading }))

    expect(numbered).toEqual([
      { slug: 'copyright', heading: 'How to submit a notice' },
    ])
  })

  it('keeps bullet lists in every document that has lists', () => {
    const bulleted = new Set(
      allBlocks()
        .filter(({ block }) => block.kind === 'list' && !block.ordered)
        .map(({ slug }) => slug),
    )

    expect([...bulleted].sort()).toEqual([
      'artist-agreement',
      'community',
      'complaints',
      'copyright',
      'privacy',
      'terms',
    ])
  })

  it('lays out the Privacy Policy tables with a header and full rows', () => {
    const privacy = LEGAL_DOCUMENTS.find(({ slug }) => slug === 'privacy')
    const tables = (privacy?.sections ?? [])
      .flatMap((section) => section.blocks)
      .filter((block) => block.kind === 'table')

    expect(tables).toHaveLength(2)
    for (const table of tables) {
      expect(table.header).toHaveLength(3)
      expect(table.rows.length).toBeGreaterThan(1)
    }
  })

  it('shows an editorial note in the Complaints page', () => {
    const notes = allBlocks().filter(({ block }) => block.kind === 'note')

    expect(notes.map(({ slug }) => slug)).toEqual(['complaints'])
  })
})
