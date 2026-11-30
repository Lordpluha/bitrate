import bitrateMark from '@/assets/brand/bitrate-mark.png'
import nightSignal from '@/assets/brand/night-signal.webp'
import { useT } from '@/shared/i18n/useT'

export type AuthBrandPanelProps = {
  /** The screen's line over the art (`Your music, ready when you are.`, `One more step.`). */
  headline: string
}

/** The design's `Auth/Brand Panel`: the night-signal art, the lockup and the screen's line. */
export const AuthBrandPanel = ({ headline }: AuthBrandPanelProps) => {
  const t = useT()

  return (
    <div
      className="flex w-[640px] shrink-0 flex-col justify-between bg-center bg-cover p-12"
      style={{ backgroundImage: `url(${nightSignal})` }}
    >
      <div className="flex items-center gap-2.5">
        <img alt="" className="size-8 object-contain" src={bitrateMark} />
        <span className="font-display font-semibold text-[22px] text-white">
          {t('common.appName')}
        </span>
      </div>
      <div className="flex flex-col gap-3">
        <p className="max-w-[460px] font-display font-semibold text-[44px] text-white leading-[1.05] tracking-[-0.6px]">
          {headline}
        </p>
        <p className="text-base text-neutral-200">{t('auth.brand.subline')}</p>
      </div>
    </div>
  )
}
