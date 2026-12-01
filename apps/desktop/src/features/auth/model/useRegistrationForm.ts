import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { register } from '@/entities/session/api/register'
import { ROUTES } from '@/shared/config/routes'
import {
  acceptedField,
  emailField,
  passwordField,
  passwordsMatchMessage,
  usernameField,
} from './credentialSchemas'

const registrationSchema = z
  .object({
    fullName: usernameField,
    email: emailField,
    password: passwordField,
    confirmPassword: z.string(),
    acceptLegal: acceptedField,
  })
  .refine(({ password, confirmPassword }) => password === confirmPassword, {
    message: passwordsMatchMessage,
    path: ['confirmPassword'],
  })

export type RegistrationValues = z.infer<typeof registrationSchema>

/**
 * Sign-up. The API's username carries the name the listener types (as on the web). No session
 * starts: the next screen asks them to confirm the email first.
 */
export const useRegistrationForm = () => {
  const navigate = useNavigate()
  const form = useForm<RegistrationValues>({
    resolver: zodResolver(registrationSchema),
    defaultValues: {
      fullName: '',
      email: '',
      password: '',
      confirmPassword: '',
      acceptLegal: false,
    },
  })

  const submit = useMutation({
    mutationFn: ({ fullName, email, password }: RegistrationValues) =>
      register({ username: fullName, email, password }),
    meta: { silent: true },
    onSuccess: (_result, { email }) =>
      navigate({ href: `${ROUTES.verifyEmail}?email=${encodeURIComponent(email)}` }),
  })

  return { form, submit, onSubmit: form.handleSubmit((values) => submit.mutate(values)) }
}
