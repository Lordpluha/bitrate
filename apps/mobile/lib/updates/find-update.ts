import { z } from 'zod'

/** `latest-android.json` of a GitHub Release; `release_apps_reusable.yml` writes it. */
const manifestSchema = z.object({
  version: z.string().regex(/^\d+\.\d+\.\d+$/),
  /** The APK. */
  url: z.url(),
  /** The release page. */
  notes: z.url(),
})

export type UpdateOffer = z.infer<typeof manifestSchema>

type FindUpdateInput = { manifest: unknown; installed: string }

const parts = (version: string) => version.split('.').map(Number)

/** The release the manifest describes, if it is newer than the installed version. */
export function findUpdate({ manifest, installed }: FindUpdateInput): UpdateOffer | null {
  const release = manifestSchema.parse(manifest)
  const current = parts(installed)
  const difference = parts(release.version)
    .map((part, index) => part - (current[index] ?? 0))
    .find((delta) => delta !== 0)

  return difference !== undefined && difference > 0 ? release : null
}
