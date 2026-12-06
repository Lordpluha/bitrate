import { describe, expect, it } from '@jest/globals'
import { toDocsPage } from './to-docs-page'

describe('toDocsPage', () => {
  it('turns a page into a document at its public docs.bitrate.me route', () => {
    const page = toDocsPage(
      'architecture/0013-docs-sync.md',
      '# ADR-0013: Docs ownership\n\nStatus: Accepted\n\nThe docs site owns product docs.',
    )

    expect(page).toEqual({
      slug: 'docs/architecture/docs-sync',
      title: 'ADR-0013: Docs ownership',
      audience: 'all',
      locale: 'en',
      url: 'https://docs.bitrate.me/docs/architecture/docs-sync',
      body: '# ADR-0013: Docs ownership\n\nStatus: Accepted\n\nThe docs site owns product docs.',
    })
  })

  it('takes the title and id from the front matter and drops the front matter', () => {
    const page = toDocsPage(
      'guides/env.md',
      '---\nid: environment\ntitle: Environment variables\nsidebar_position: 2\n---\n\nSet them.',
    )

    expect(page?.title).toBe('Environment variables')
    expect(page?.url).toBe('https://docs.bitrate.me/docs/guides/environment')
    expect(page?.body).toBe('Set them.')
  })

  it('serves an index or README page at its folder', () => {
    expect(toDocsPage('architecture/index.md', '# Architecture')?.url).toBe(
      'https://docs.bitrate.me/docs/architecture/',
    )
    expect(toDocsPage('packages/README.md', '# Packages')?.url).toBe(
      'https://docs.bitrate.me/docs/packages/',
    )
  })

  it('honours an explicit slug', () => {
    expect(toDocsPage('intro.md', '---\nslug: /start\n---\n# Start')?.url).toBe(
      'https://docs.bitrate.me/docs/start',
    )
  })

  it('skips drafts and unlisted pages, which the site does not publish', () => {
    expect(toDocsPage('plans/next.md', '---\ndraft: true\n---\n# Next')).toBeUndefined()
    expect(toDocsPage('plans/hidden.md', '---\nunlisted: true\n---\n# Hidden')).toBeUndefined()
  })

  it('falls back to the file name for a page without any title', () => {
    expect(toDocsPage('brand/voice.md', 'Short and plain.')?.title).toBe('voice')
  })
})
