import { splitGenreTags } from '@common/genres'
import { parseFile } from 'music-metadata'

/**
 * Genre tags embedded in an uploaded master (ID3, Vorbis comments, RIFF INFO), or none when the
 * file carries no readable tags. Tags only ever become suggestions, so a parse failure is not
 * an upload failure.
 */
export async function readEmbeddedGenres(path: string): Promise<string[]> {
  try {
    const { common } = await parseFile(path, { duration: false, skipCovers: true })
    return splitGenreTags(common?.genres ?? [])
  } catch {
    return []
  }
}
