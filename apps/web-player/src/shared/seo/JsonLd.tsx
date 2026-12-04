/** A schema.org node, without its `@context`. */
export type JsonLdNode = { '@type': string; [property: string]: unknown }

/** Structured data for search engines. `<` is escaped, so a title cannot close the script tag. */
export const JsonLd = ({ node }: { node: JsonLdNode }) => {
  const json = JSON.stringify({
    '@context': 'https://schema.org',
    ...node,
  }).replaceAll('<', '\\u003c')

  return (
    <script
      // biome-ignore lint/security/noDangerouslySetInnerHtml: JSON-LD has to be raw script text, escaped above
      dangerouslySetInnerHTML={{ __html: json }}
      type="application/ld+json"
    />
  )
}
