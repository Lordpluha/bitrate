import { cn } from '@bitrate/ui-react'
import { useEffect, useRef } from 'react'
import { getPlayerElement } from '@/entities/player/model/playerElement'
import { usePlaybackTime } from '@/entities/player/model/usePlaybackTime'
import { useT } from '@/shared/i18n/useT'
import { activeLineIndex, type Lyrics } from '../model/parseLyrics'

export type LyricLinesProps = {
  lyrics: Lyrics
}

const lineClass = 'text-left font-display font-semibold text-[32px] leading-tight transition-colors'

/**
 * The design's lyric lines. Synced lyrics light up the line being sung, keep it in view and
 * seek to a line when it is pressed; plain lyrics are shown as they are.
 */
export const LyricLines = ({ lyrics }: LyricLinesProps) => {
  const t = useT()
  const seconds = usePlaybackTime()
  const active = lyrics.timed ? activeLineIndex(lyrics.lines, seconds) : -1
  const activeRef = useRef<HTMLButtonElement | null>(null)

  useEffect(() => {
    if (active >= 0) activeRef.current?.scrollIntoView({ block: 'center', behavior: 'smooth' })
  }, [active])

  if (!lyrics.timed) {
    return (
      <p className={cn(lineClass, 'whitespace-pre-line text-foreground')}>
        {lyrics.lines.map(({ text }) => text).join('\n')}
      </p>
    )
  }

  return (
    <ol className="flex flex-col gap-2">
      {lyrics.lines.map((line, index) => (
        <li key={`${line.time}:${line.text}`}>
          <button
            aria-current={index === active || undefined}
            className={cn(
              lineClass,
              index === active ? 'text-foreground' : 'text-muted-foreground hover:text-foreground',
            )}
            onClick={() => line.time !== null && getPlayerElement()?.seek(line.time)}
            ref={index === active ? activeRef : undefined}
            title={t('content.lyrics.seekTo')}
            type="button"
          >
            {line.text || '♪'}
          </button>
        </li>
      ))}
    </ol>
  )
}
