import { ROUTES } from '@/shared/routes'

type ShouldOfferTastePickerInput = {
  /** Already offered in this browser session. */
  offered: boolean
  pathname: string
  status: 'PENDING' | 'DONE' | 'SKIPPED' | undefined
}

/** The picker opens by itself once, for a listener who has neither saved nor skipped it. */
export const shouldOfferTastePicker = ({
  offered,
  pathname,
  status,
}: ShouldOfferTastePickerInput) =>
  status === 'PENDING' && !offered && !pathname.startsWith(ROUTES.tastePicker)
