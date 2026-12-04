import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { login } from '@/entities/session/api/login'
import { sessionQuery } from '@/entities/session/api/sessionQuery'
import { ROUTES } from '@/shared/config/routes'
import { emailField, passwordField } from './credentialSchemas'

const loginSchema = z.object({ email: emailField, password: passwordField })

export type LoginValues = z.infer<typeof loginSchema>

/**
 * The login form. A correct password either opens the player (after the cached "signed out"
 * answer is dropped) or, with two-step verification on, the code screen.
 */
export const useLoginForm = () => {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const form = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  })

  const submit = useMutation({
    mutationFn: login,
    meta: { silent: true },
    onSuccess: async (outcome) => {
      if (outcome === 'needs-2fa') return navigate({ href: ROUTES.twoFactorLogin })
      await queryClient.invalidateQueries({ queryKey: sessionQuery.queryKey })
      return navigate({ href: ROUTES.home, replace: true })
    },
  })

  return { form, submit, onSubmit: form.handleSubmit((values) => submit.mutate(values)) }
}
