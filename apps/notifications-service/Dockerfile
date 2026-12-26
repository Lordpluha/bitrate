# notifications-service. The stages mirror apps/api/Dockerfile, which explains the choices.

FROM node:26-alpine AS base
ENV TURBO_TEAM=team_Ao32Preb1GI1Ohd56uSdfxEZ
RUN npm install -g pnpm@12.26.0
WORKDIR /app

FROM base AS pruner
RUN npm install -g turbo@2.11.7
COPY . .
RUN turbo prune @bitrate/notifications-service --docker

FROM base AS dependencies
COPY --from=pruner /app/out/json/ ./
# The root postinstall runs these two; they return early under the SKIP_* flags.
COPY scripts/setup-graphify.mjs scripts/setup-rtk.mjs ./scripts/
RUN SKIP_GRAPHIFY_INSTALL=1 SKIP_RTK_INSTALL=1 pnpm install --frozen-lockfile

FROM base AS build
COPY --from=dependencies /app/ ./
COPY --from=pruner /app/out/full/ ./
RUN --mount=type=secret,id=turbo_token,env=TURBO_TOKEN \
    pnpm exec turbo run build --filter=@bitrate/notifications-service

FROM base AS prod-dependencies
COPY --from=pruner /app/out/json/ ./
COPY scripts/setup-graphify.mjs scripts/setup-rtk.mjs ./scripts/
RUN SKIP_GRAPHIFY_INSTALL=1 SKIP_RTK_INSTALL=1 pnpm install --prod --frozen-lockfile

FROM base AS production
ENV NODE_ENV=production
RUN apk upgrade --no-cache
RUN addgroup --system --gid 1001 nodejs && \
    adduser --system --uid 1001 --ingroup nodejs notifications

COPY --from=prod-dependencies --chown=notifications:nodejs /app/ ./
COPY --from=build --chown=notifications:nodejs /app/packages/notification-contracts/dist ./packages/notification-contracts/dist
# Contains the generated Prisma Client: it is compiled from src/generated.
COPY --from=build --chown=notifications:nodejs /app/apps/notifications-service/dist ./apps/notifications-service/dist
# For `db:migration:deploy`, which runs from this image.
COPY --chown=notifications:nodejs apps/notifications-service/prisma ./apps/notifications-service/prisma
COPY --chown=notifications:nodejs apps/notifications-service/prisma.config.ts ./apps/notifications-service/

USER notifications
WORKDIR /app/apps/notifications-service
EXPOSE 3010
HEALTHCHECK --interval=30s --timeout=3s --start-period=20s --retries=3 \
    CMD node -e "fetch('http://127.0.0.1:3010/health/live').then((r) => process.exit(r.ok ? 0 : 1), () => process.exit(1))"
CMD ["node", "--import", "./dist/instrument.js", "dist/main.js"]
