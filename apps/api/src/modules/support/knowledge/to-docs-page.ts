import type { KnowledgeDocument } from '@bitrate/support-core'
import { splitFrontMatter } from './split-front-matter'

/** Where apps/docs serves its `docs/` folder (docusaurus.config.ts: url + docs route). */
const DOCS_BASE_URL = 'https://docs.bitrate.me/docs'

/** Docusaurus drops a number prefix used for ordering, e.g. `0013-` of an ADR. */
const NUMBER_PREFIX = /^\d+[-_.]\s*/

/** Pages served at their folder's route. */
const FOLDER_PAGES = new Set(['index', 'readme'])

/**
 * A public docs page (apps/docs/docs, published at docs.bitrate.me) as a knowledge document
 * for every audience, or `undefined` for a draft or unlisted page the site hides. The route
 * follows Docusaurus: front-matter `slug`, else the folders plus `id` or the file name, with
 * number prefixes dropped. Docs are English only.
 */
export function toDocsPage(path: string, raw: string): KnowledgeDocument | undefined {
  const { fields, body } = splitFrontMatter(raw)
  if (fields.get('draft') === 'true' || fields.get('unlisted') === 'true') return undefined

  const route = docsRoute(path, fields)
  const fileName = path.split('/').at(-1)?.replace(/\.md$/, '') ?? path
  const heading = /^#\s+(.+)$/m.exec(body)?.[1]?.trim()
  return {
    slug: `docs/${route.replace(/^\/|\/$/g, '') || 'index'}`,
    title: fields.get('title') || heading || fileName,
    audience: 'all',
    locale: 'en',
    url: `${DOCS_BASE_URL}/${route.replace(/^\//, '')}`,
    body,
  }
}

function docsRoute(path: string, fields: ReadonlyMap<string, string>): string {
  const segments = path.replace(/\.md$/, '').split('/')
  const folders = segments.slice(0, -1).map((segment) => segment.replace(NUMBER_PREFIX, ''))
  const slug = fields.get('slug')
  if (slug) return slug.startsWith('/') ? slug.slice(1) : [...folders, slug].join('/')

  const name = fields.get('id') ?? segments.at(-1)?.replace(NUMBER_PREFIX, '') ?? ''
  if (FOLDER_PAGES.has(name.toLowerCase())) return `${folders.join('/')}/`
  return [...folders, name].join('/')
}
