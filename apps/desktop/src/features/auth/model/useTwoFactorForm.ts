import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { sessionQuery } from '@/entities/session/api/sessionQuery'
import { verifyTwoFactorLogin } from '@/entities/session/api/verifyTwoFactorLogin'
import { ROUTES } from '@/shared/config/routes'
import { codeField } from './credentialSchemas'

const twoFactorSchema = z.object({ code: codeField })

export type TwoFactorValues = z.infer<typeof twoFactorSchema>

/** The second login step: a valid code finishes the session and opens the player. */
export const useTwoFactorForm = () => {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const form = useForm<TwoFactorValues>({
    resolver: zodResolver(twoFactorSchema),
    defaultValues: { code: '' },
  })

  const submit = useMutation({
    mutationFn: ({ code }: TwoFactorValues) => verifyTwoFactorLogin(code),
    meta: { silent: true },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: sessionQuery.queryKey })
      return navigate({ href: ROUTES.home, replace: true })
    },
  })

  return { form, submit, onSubmit: form.handleSubmit((values) => submit.mutate(values)) }
}
