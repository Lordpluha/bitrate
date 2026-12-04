import { createFileRoute, notFound } from '@tanstack/react-router'
import { LegalView } from '@views/LegalView'

export const Route = createFileRoute('/legal/$slug')({
  /** An unknown slug is a 404 rather than an empty page. */
  loader: async ({ params }) => {
    // Loaded here, or every page would ship the legal texts with the route tree.
    const { findLegalDocument } = await import('@shared/legal')
    const document = findLegalDocument({ slug: params.slug })
    if (!document) throw notFound()
    return document
  },
  /** Draft documents are marked as such and kept out of search until they are reviewed. */
  head: ({ loaderData }) => ({
    meta:
      loaderData && !loaderData.draft
        ? [{ title: loaderData.title }]
        : [
            { title: `${loaderData?.title ?? 'Legal'} (draft)` },
            { name: 'robots', content: 'noindex, nofollow' },
          ],
  }),
  component: LegalPage,
})

function LegalPage() {
  const document = Route.useLoaderData()
  return <LegalView document={document} />
}
