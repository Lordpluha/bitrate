import type { LoginResult } from '@common/auth.types'
import type { AppConfig } from '@common/config'
import { LegalAcceptanceRequiredError } from '@common/legal'
import { PrismaService } from '@infra/prisma/prisma.service'
import {
  type OAuthProfile,
  type OAuthProvider,
  OAuthProviderClient,
  OAuthSignInError,
  oauthUsername,
  type SignInAccount,
} from '@modules/auth-core'
import { currentLegalAcceptance } from '@modules/users/current-legal-acceptance'
import { ConflictException, Injectable } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { Prisma } from '@prisma/client'
import { isSelfDeleted, resolvePendingDeletion } from './account-deletion/resolve-pending-deletion'
import { UserAuthService } from './user-auth.service'

/** What the user accepted before leaving for the provider. */
interface LegalAcceptance {
  acceptLegal: boolean
  /** Cancel a deletion the listener asked for earlier. */
  restoreAccount?: boolean
}

/** The listener OAuth routes; the provider returns to `<this>/<provider>/callback`. */
const CALLBACK_BASE = 'auth/oauth'

/** Listener social sign-in: the provider round trip, then account lookup, linking or creation. */
@Injectable()
export class OAuthService {
  private readonly provider: OAuthProviderClient

  constructor(
    private readonly prisma: PrismaService,
    private readonly auth: UserAuthService,
    config: ConfigService<AppConfig>,
  ) {
    this.provider = new OAuthProviderClient(config)
  }

  /** A random CSRF state the callback must echo back. */
  generateState(): string {
    return this.provider.generateState()
  }

  /** Google's consent URL for this state. */
  getGoogleAuthUrl(state: string): string {
    return this.provider.authUrl('google', CALLBACK_BASE, state)
  }

  /** Exchanges a Google code and signs the matching listener in. */
  handleGoogleCallback(code: string, acceptance: LegalAcceptance): Promise<LoginResult> {
    return this.handleCallback('google', code, acceptance)
  }

  /** Facebook's consent URL for this state. */
  getFacebookAuthUrl(state: string): string {
    return this.provider.authUrl('facebook', CALLBACK_BASE, state)
  }

  /** Exchanges a Facebook code and signs the matching listener in. */
  handleFacebookCallback(code: string, acceptance: LegalAcceptance): Promise<LoginResult> {
    return this.handleCallback('facebook', code, acceptance)
  }

  /**
   * Exchanges a provider code and finds, links or creates the matching listener without opening a
   * session. A native app's sign-in ends here: the session is opened later, when the app redeems
   * the one-time code it was handed (`NativeOAuthSignInService`).
   */
  async resolveUser(
    provider: OAuthProvider,
    code: string,
    acceptance: LegalAcceptance,
  ): Promise<SignInAccount> {
    const profile = await this.provider.exchange(provider, code, CALLBACK_BASE)
    return this.findOrCreateUser(provider, profile, acceptance)
  }

  private async handleCallback(
    provider: OAuthProvider,
    code: string,
    acceptance: LegalAcceptance,
  ): Promise<LoginResult> {
    const profile = await this.provider.exchange(provider, code, CALLBACK_BASE)
    return this.findOrCreateUserAndLogin(provider, profile, acceptance)
  }

  /** Signs in the account linked to the provider identity, linking or creating one first. */
  private async findOrCreateUserAndLogin(
    provider: OAuthProvider,
    profile: OAuthProfile,
    acceptance: LegalAcceptance,
  ): Promise<LoginResult> {
    return this.auth.signInVerified(await this.findOrCreateUser(provider, profile, acceptance))
  }

  /** The account linked to the provider identity, linking or creating one first. */
  private async findOrCreateUser(
    provider: OAuthProvider,
    profile: OAuthProfile,
    acceptance: LegalAcceptance,
  ): Promise<SignInAccount> {
    const existing = await this.prisma.userOAuthAccount.findUnique({
      where: { provider_providerAccountId: { provider, providerAccountId: profile.id } },
      select: {
        user: {
          select: {
            id: true,
            username: true,
            twoFactorEnabled: true,
            deletedAt: true,
            selfDeletedAt: true,
          },
        },
      },
    })

    if (existing) {
      const { user } = existing
      if (user.deletedAt && !isSelfDeleted(user)) {
        throw new OAuthSignInError('account_unavailable', 'Invalid credentials')
      }
      if (user.deletedAt && !acceptance.restoreAccount) {
        throw new OAuthSignInError('deletion_pending', 'The account is being deleted')
      }
      await resolvePendingDeletion({ prisma: this.prisma, account: user, restore: true })
      return existing.user
    }

    // An account with this email is linked to the provider only once it has verified the
    // address: the provider vouches for the email too, so both belong to the same person.
    // An unverified address proves nothing about who registered it, so that account is left
    // alone and the user is told to sign in with the password instead. 2FA still applies,
    // because the linked account signs in through the same path as a password login.
    // `deletedAt: null` — a soft-deleted account's email is treated as free, matching every
    // other lookup this module makes; see `UserAuthGuard` for the request-time half.
    const existingUser = await this.prisma.user.findFirst({
      where: { email: { equals: profile.email, mode: 'insensitive' }, deletedAt: null },
    })
    if (existingUser && !existingUser.emailVerifiedAt) {
      throw new OAuthSignInError(
        'account_exists',
        'An account with this email already exists. Log in with your password and verify your email to link OAuth.',
      )
    }

    if (existingUser) {
      await this.prisma.userOAuthAccount.create({
        data: { userId: existingUser.id, provider, providerAccountId: profile.id },
      })
      return existingUser
    }

    // A brand-new account is only created once the legal documents were accepted.
    if (!acceptance.acceptLegal) throw new LegalAcceptanceRequiredError()
    let user: Awaited<ReturnType<typeof this.prisma.user.create>>
    try {
      // The account and its provider link are one write, so a failure never leaves an
      // account that no provider can sign in to.
      user = await this.prisma.user.create({
        data: {
          email: profile.email,
          username: oauthUsername(profile.name),
          password: null,
          avatar: null,
          description: null,
          emailVerifiedAt: new Date(),
          updatedAt: new Date(),
          ...currentLegalAcceptance(),
          oauthAccounts: { create: { provider, providerAccountId: profile.id } },
        },
      })
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
        throw new ConflictException('Failed to generate a unique username, please try again')
      }
      throw err
    }

    return user
  }
}
