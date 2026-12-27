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

const isFilled = (value: unknown): boolean =>
  typeof value === 'string' && value.trim().length > 0

describe('legal document structure', () => {
  it.each(
    LEGAL_DOCUMENTS.map((document) => [document.slug, document] as const),
  )(
    '%s opens with an untitled lead-in followed by headed sections',
    (_slug, document) => {
      expect(document.sections.length).toBeGreaterThan(1)

      const [leadIn, ...rest] = document.sections

      expect(leadIn?.heading).toBeNull()
      for (const section of rest) {
        expect(isFilled(section.heading)).toBe(true)
      }
    },
  )

  it('gives every section at least one block', () => {
    for (const document of LEGAL_DOCUMENTS) {
      for (const section of document.sections) {
        expect(
          Array.isArray(section.blocks) && section.blocks.length > 0,
          `${document.slug} / ${section.heading}`,
        ).toBe(true)
      }
    }
  })

  it('renders only known block kinds', () => {
    for (const { block } of allBlocks()) {
      expect(['paragraph', 'note', 'list', 'table']).toContain(block.kind)
    }
  })

  it('gives every paragraph and note some text', () => {
    for (const { slug, heading, block } of allBlocks()) {
      if (block.kind === 'paragraph' || block.kind === 'note') {
        expect(isFilled(block.text), `${slug} / ${heading}`).toBe(true)
      }
    }
  })

  it('gives every list at least one non-empty item', () => {
    for (const { slug, heading, block } of allBlocks()) {
      if (block.kind === 'list') {
        expect(block.items.length, `${slug} / ${heading}`).toBeGreaterThan(0)
        expect(block.items.every(isFilled)).toBe(true)
      }
    }
  })

  it('fills every table cell under a column header', () => {
    for (const { slug, heading, block } of allBlocks()) {
      if (block.kind === 'table') {
        expect(block.header.length, `${slug} / ${heading}`).toBeGreaterThan(1)
        expect(block.header.every(isFilled)).toBe(true)
        expect(block.rows.length).toBeGreaterThan(0)
        for (const row of block.rows) {
          expect(row).toHaveLength(block.header.length)
          expect(row.every(isFilled)).toBe(true)
        }
      }
    }
  })

  it('numbers only the list of what a copyright notice must contain', () => {
    const lists = allBlocks().filter(({ block }) => block.kind === 'list')
    const ordered = lists.filter(
      ({ block }) => block.kind === 'list' && block.ordered,
    )

    expect(lists.length).toBeGreaterThan(1)
    expect(ordered).toHaveLength(1)
    expect(ordered[0]?.slug).toBe('copyright')
    expect(JSON.stringify(ordered[0]?.block)).toContain('**Signature**')
  })

  it('has the tables the Privacy Policy and the complaints page show', () => {
    const tables = allBlocks().filter(({ block }) => block.kind === 'table')

    expect(tables.map(({ slug }) => slug)).toEqual([
      'privacy',
      'privacy',
      'complaints',
    ])
  })
})
