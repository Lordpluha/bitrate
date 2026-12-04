import { createZodDto } from 'nestjs-zod'
import { z } from 'zod'

export const DeleteAccountSchema = z.strictObject({
  password: z
    .string()
    .max(32)
    .optional()
    .describe('The current password; required when the account has one'),
  username: z
    .string()
    .max(255)
    .optional()
    .describe('The username, typed as confirmation by an account without a password'),
})

export class DeleteAccountDto extends createZodDto(DeleteAccountSchema) {}
