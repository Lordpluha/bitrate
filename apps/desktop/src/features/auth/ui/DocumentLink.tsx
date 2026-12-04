import { type LegalDocument, legalUrl } from '@/shared/config/legalUrl'

export type DocumentLinkProps = {
  document: LegalDocument
  label: string
}

/** A legal document on the website; the desktop shell opens it in the system browser. */
export const DocumentLink = ({ document, label }: DocumentLinkProps) => (
  <a
    className="text-foreground underline underline-offset-2 hover:text-primary"
    href={legalUrl(document)}
    rel="noreferrer"
    target="_blank"
  >
    {label}
  </a>
)
