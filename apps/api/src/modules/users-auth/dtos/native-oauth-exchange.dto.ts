import { isPkceVerifier } from '@modules/auth-core'
import { ApiProperty } from '@nestjs/swagger'
import { z } from 'zod'

/** Codes are 43 characters; the bound only stops oversized input before it reaches Redis. */
const MAX_CODE_LENGTH = 128

/** The native app's exchange body: the code it was redirected with and its PKCE verifier. */
export const NativeOAuthExchangeSchema = z.object({
  code: z.string().min(1).max(MAX_CODE_LENGTH),
  codeVerifier: z.string().refine(isPkceVerifier, 'Invalid PKCE code verifier'),
})

/** Redeems a native app's one-time social sign-in code. */
export class NativeOAuthExchangeDto {
  /** The code from `bitrate://auth/callback?code=…`. */
  @ApiProperty({
    example: 'Zm9vYmFyYmF6cXV4cXV1eGNvcmdlZ3JhdWx0Z2FycGx5',
    description: 'One-time code the API redirected the app with; valid for 60 seconds, once',
  })
  code: string

  /** The verifier whose S256 hash the app sent as `codeChallenge` when it started the flow. */
  @ApiProperty({
    example: 'dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk',
    description: 'RFC 7636 code verifier, 43–128 unreserved characters',
  })
  codeVerifier: string
}
