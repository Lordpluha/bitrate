import { create } from 'zustand'
import { persist } from 'zustand/middleware'

type ShellLayoutState = {
  /** The library shows icons and covers only (the design's `Shell/Library Panel Mini`). */
  libraryCollapsed: boolean
  /** The Now Playing panel is hidden. */
  nowPlayingHidden: boolean
  toggleLibrary: () => void
  toggleNowPlaying: () => void
}

/** How the listener arranged the window, remembered across launches. */
export const useShellLayoutStore = create<ShellLayoutState>()(
  persist(
    (set) => ({
      libraryCollapsed: false,
      nowPlayingHidden: false,
      toggleLibrary: () => set(({ libraryCollapsed }) => ({ libraryCollapsed: !libraryCollapsed })),
      toggleNowPlaying: () =>
        set(({ nowPlayingHidden }) => ({ nowPlayingHidden: !nowPlayingHidden })),
    }),
    { name: 'bitrate-shell-layout' },
  ),
)
