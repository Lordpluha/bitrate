import { ApiProperty } from '@nestjs/swagger'
import type { User } from '@prisma/client'

/** Represents the user entity. */
export class UserEntity implements User {
  /** The id value. */
  @ApiProperty()
  id: string

  /** The username value. */
  @ApiProperty()
  username: string

  /** The email value. */
  @ApiProperty()
  email: string

  /** The password value. */
  @ApiProperty({ nullable: true })
  password: string | null

  /** The created at value. */
  @ApiProperty()
  createdAt: Date

  /** The description value. */
  @ApiProperty()
  description: string | null

  /** The avatar value. */
  @ApiProperty()
  avatar: string | null

  /** The updated at value. */
  @ApiProperty()
  updatedAt: Date

  /** The two factor secret value. */
  @ApiProperty({ nullable: true })
  twoFactorSecret: string | null

  /** The two factor enabled value. */
  @ApiProperty()
  twoFactorEnabled: boolean

  /** Email verification timestamp. */
  @ApiProperty({ nullable: true })
  emailVerifiedAt: Date | null

  /** Consecutive failed login attempts. */
  @ApiProperty()
  failedLoginAttempts: number

  /** Account lock expiration timestamp. */
  @ApiProperty({ nullable: true })
  lockedUntil: Date | null

  /** Soft deletion timestamp. */
  @ApiProperty({ nullable: true })
  deletedAt: Date | null

  /** Equals `deletedAt` when the owner deleted the account; signing in may still cancel that. */
  @ApiProperty({ type: Date, nullable: true })
  selfDeletedAt: Date | null

  /** Transactional-email locale, set at registration from Accept-Language. */
  @ApiProperty()
  locale: string

  /** Revision of the Terms of Use, Community Guidelines and Privacy Policy accepted at registration, if recorded. */
  @ApiProperty({ nullable: true, type: String })
  legalVersion: string | null

  /** When that revision was accepted, if recorded. */
  @ApiProperty({ nullable: true, type: Date })
  legalAcceptedAt: Date | null
}
