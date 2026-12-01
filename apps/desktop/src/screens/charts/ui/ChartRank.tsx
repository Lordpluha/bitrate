export type ChartRankProps = {
  rank: number
}

/** A chart place in the design's large display numerals. */
export const ChartRank = ({ rank }: ChartRankProps) => (
  <span className="w-8 shrink-0 text-center font-display font-semibold text-[20px] text-foreground">
    {rank}
  </span>
)
