import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useRouter } from 'expo-router'
import { useState } from 'react'
import { StyleSheet, View } from 'react-native'

import { LegalConsent } from '@/components/auth/legal-consent'
import { ThemedText } from '@/components/themed-text'
import { Button } from '@/components/ui/button'
import { FormAlert } from '@/components/ui/form-alert'
import { spacing } from '@/constants/theme'
import { useI18n } from '@/hooks/use-i18n'
import { ME_QUERY_KEY } from '@/lib/auth/me-query'
import type { SocialProvider } from '@/lib/auth/oauth-start-url'
import { signInWithProvider } from '@/lib/auth/sign-in-with-provider'
import { socialErrorKey } from '@/lib/auth/social-error-key'

import type { SocialSignInProps } from './social-sign-in.types'

/**
 * Google and Facebook sign-in for Android. A provider can create an account, so it only starts
 * once the documents are accepted; before that the buttons say so instead of doing nothing. The
 * sign-in runs in the system browser and comes back on `bitrate://auth/callback`.
 */
export function SocialSignIn({ accepted, onConsentMissing }: SocialSignInProps) {
  const { t } = useI18n()
  const router = useRouter()
  const queryClient = useQueryClient()
  const [ownAccepted, setOwnAccepted] = useState(false)
  const [isConsentErrorShown, setIsConsentErrorShown] = useState(false)
  const hasOwnCheckbox = accepted === undefined
  const isAccepted = accepted ?? ownAccepted

  const signIn = useMutation({
    mutationFn: signInWithProvider,
    onSuccess: async (result) => {
      if (result.kind === 'two-factor') router.push('/two-factor')
      if (result.kind === 'signed-in') await queryClient.invalidateQueries({ queryKey: ME_QUERY_KEY })
    },
  })

  const start = (provider: SocialProvider) => {
    if (isAccepted) {
      signIn.mutate({ provider })
      return
    }
    if (hasOwnCheckbox) setIsConsentErrorShown(true)
    else onConsentMissing?.()
  }

  const changeOwnAccepted = (checked: boolean) => {
    setOwnAccepted(checked)
    if (checked) setIsConsentErrorShown(false)
  }

  const failure = signIn.isError
    ? 'auth.social.failed'
    : signIn.data?.kind === 'failed'
      ? socialErrorKey(signIn.data.error)
      : null
  const pendingProvider = signIn.isPending ? signIn.variables?.provider : undefined

  return (
    <View style={styles.root}>
      <ThemedText style={styles.or} tone="textSecondary">
        {t('auth.social.or')}
      </ThemedText>
      {hasOwnCheckbox ? (
        <LegalConsent
          checked={ownAccepted}
          error={isConsentErrorShown ? t('auth.validation.legal') : null}
          onChange={changeOwnAccepted}
        />
      ) : null}
      <Button
        disabled={signIn.isPending}
        label={t('auth.social.google')}
        loading={pendingProvider === 'google'}
        onPress={() => start('google')}
        variant="secondary"
      />
      <Button
        disabled={signIn.isPending}
        label={t('auth.social.facebook')}
        loading={pendingProvider === 'facebook'}
        onPress={() => start('facebook')}
        variant="secondary"
      />
      {failure ? <FormAlert message={t(failure)} /> : null}
    </View>
  )
}

const styles = StyleSheet.create({
  root: { gap: spacing['3'] },
  or: { textAlign: 'center' },
})
