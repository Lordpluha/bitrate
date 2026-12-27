import { TastePickerPage } from '@views/TastePicker'
import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Your taste',
}

type TastePickerRouteProps = {
  searchParams: Promise<{ from?: string }>
}

/** `?from=settings` reopens the picker to edit earlier picks; otherwise it is the sign-up step. */
export default async function TastePickerRoute({
  searchParams,
}: TastePickerRouteProps) {
  const { from } = await searchParams
  return (
    <TastePickerPage mode={from === 'settings' ? 'settings' : 'onboarding'} />
  )
}
