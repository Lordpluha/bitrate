import { CacheModule } from '@infra/cache/cache.module'
import { MailModule } from '@infra/mail/mail.module'
import { PrismaModule } from '@infra/prisma/prisma.module'
import { TokensModule } from '@modules/tokens/tokens.module'
import { PlaybackSessionsModule } from '@modules/tracks/playback'
import { forwardRef, Module } from '@nestjs/common'
import { UsersModule } from '../users/users.module'
import { AccountDeletionController } from './account-deletion/account-deletion.controller'
import { AccountDeletionService } from './account-deletion/account-deletion.service'
import { NativeOAuthController } from './native-oauth/native-oauth.controller'
import { NativeOAuthCodeService } from './native-oauth/native-oauth-code.service'
import { NativeOAuthSignInService } from './native-oauth/native-oauth-sign-in.service'
import { OAuthService } from './oauth.service'
import { TwoFactorService } from './two-factor.service'
import { UserAuthService } from './user-auth.service'
import { UsersAuthController } from './users-auth.controller'
import { OptionalUserAuthGuard, UserAuthGuard } from './users-auth.guard'
import { UsersOAuthController } from './users-oauth.controller'

@Module({
  imports: [
    PrismaModule,
    CacheModule,
    forwardRef(() => UsersModule),
    TokensModule,
    MailModule,
    PlaybackSessionsModule,
  ],
  controllers: [
    UsersAuthController,
    UsersOAuthController,
    NativeOAuthController,
    AccountDeletionController,
  ],
  providers: [
    UserAuthService,
    AccountDeletionService,
    OAuthService,
    NativeOAuthCodeService,
    NativeOAuthSignInService,
    TwoFactorService,
    UserAuthGuard,
    OptionalUserAuthGuard,
  ],
  exports: [TokensModule, UserAuthService, UserAuthGuard, OptionalUserAuthGuard],
})
export class UsersAuthModule {}
