import type { KnowledgeDocument } from '@bitrate/support-core'
import { splitFrontMatter } from './split-front-matter'

/** Where apps/docs serves its `docs/` folder (docusaurus.config.ts: url + docs route). */
const DOCS_BASE_URL = 'https://docs.bitrate.me/docs'

/** Docusaurus drops a number prefix used for ordering, e.g. `0013-` of an ADR. */
const NUMBER_PREFIX = /^\d+[-_.]/

/** Pages served at their folder's route. */
const FOLDER_PAGES = new Set(['index', 'readme'])

/** The page's first level-1 heading, which Docusaurus uses as its title. */
const TITLE_HEADING = /^# (.+)$/m

/**
 * A public docs page (apps/docs/docs, published at docs.bitrate.me) as a knowledge document
 * for every audience, or `undefined` for a draft or unlisted page the site hides. `path` is
 * the `.md` file relative to the docs root. The route follows Docusaurus: front-matter
 * `slug`, else the folders plus `id` or the file name, with number prefixes dropped.
 * Docs are English only.
 */
export function toDocsPage(path: string, raw: string): KnowledgeDocument | undefined {
  const { fields, body } = splitFrontMatter(raw)
  if (fields.get('draft') === 'true' || fields.get('unlisted') === 'true') return undefined

  const segments = path.slice(0, -'.md'.length).split('/')
  const fileName = segments.pop() ?? ''
  const route = docsRoute(segments.map(withoutNumberPrefix), fileName, fields)
  return {
    slug: `docs/${route.replace(/\/$/, '') || 'index'}`,
    title: fields.get('title') || TITLE_HEADING.exec(body)?.[1]?.trim() || fileName,
    audience: 'all',
    locale: 'en',
    url: `${DOCS_BASE_URL}/${route}`,
    body,
  }
}

/** The page's route below the docs base, without a leading slash. */
function docsRoute(
  folders: readonly string[],
  fileName: string,
  fields: ReadonlyMap<string, string>,
): string {
  const slug = fields.get('slug')
  if (slug?.startsWith('/')) return slug.slice(1)
  if (slug) return [...folders, slug].join('/')

  const name = fields.get('id') ?? withoutNumberPrefix(fileName)
  if (FOLDER_PAGES.has(name.toLowerCase())) return folders.map((folder) => `${folder}/`).join('')
  return [...folders, name].join('/')
}

function withoutNumberPrefix(segment: string): string {
  return segment.replace(NUMBER_PREFIX, '')
}
