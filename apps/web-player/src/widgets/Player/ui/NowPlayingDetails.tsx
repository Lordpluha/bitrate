import { AboutArtist } from '@widgets/RightSidebar/AboutArtist'
import { Credits } from '@widgets/RightSidebar/Credits'
import { NextInQueue } from '@widgets/RightSidebar/NextInQueue'
import { SimilarTracks } from '@widgets/RightSidebar/SimilarTracks'

/** Up Next, similar tracks, the artist and the credits beside the full Now Playing view. */
export const NowPlayingDetails = () => (
  <section className="flex min-w-0 flex-col gap-5">
    <NextInQueue />
    <SimilarTracks />
    <AboutArtist />
    <Credits />
  </section>
)
