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

  it('serves the root index at the docs base', () => {
    const page = toDocsPage('index.md', '# Bitrate docs')

    expect(page?.url).toBe('https://docs.bitrate.me/docs/')
    expect(page?.slug).toBe('docs/index')
  })

  it('places a relative slug and an id inside the page’s folders, without number prefixes', () => {
    expect(toDocsPage('01-guides/setup.md', '---\nslug: begin\n---\n')?.url).toBe(
      'https://docs.bitrate.me/docs/guides/begin',
    )
    expect(toDocsPage('02_specs/3.player.md', '---\nid: 4-player\n---\n')?.url).toBe(
      'https://docs.bitrate.me/docs/specs/4-player',
    )
    expect(toDocsPage('plans/phase-2-rollout.md', '# Phase 2')?.slug).toBe(
      'docs/plans/phase-2-rollout',
    )
  })

  it('keeps pages whose draft or unlisted flag is false', () => {
    expect(
      toDocsPage('plans/now.md', '---\ndraft: false\nunlisted: false\n---\n# Now'),
    ).toBeDefined()
  })

  it('titles a page with its first level-1 heading only', () => {
    const title = (body: string) => toDocsPage('brand/voice.md', body)?.title

    expect(title('Intro line.\n\n# Voice and tone  \n\nText')).toBe('Voice and tone')
    expect(title('## Section\n\nWe write C# often.')).toBe('voice')
    expect(title('Short and plain.')).toBe('voice')
  })
})
