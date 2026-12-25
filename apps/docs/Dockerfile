# Multi-stage Dockerfile for the documentation site (Docusaurus).
#
# The build installs inside its own stage rather than copying node_modules across stages. That
# copy is what broke this image: pnpm's isolated linker created `apps/*/node_modules` for
# importers it read from the lockfile while leaving none for `apps/docs`, so
# `COPY --from=dependencies /app/apps/docs/node_modules` failed with "not found". Installing where
# the build runs removes the guesswork about which per-package directories exist.

# Stage 1: Base
FROM node:26-alpine AS base
ENV PNPM_HOME=/pnpm
ENV PATH=$PNPM_HOME:$PATH
# Vercel Remote Cache team id — not a secret, it only identifies which team's cache to read/
# write. TURBO_TOKEN is the credential and arrives per RUN via --mount=type=secret, so it
# never lands in an image layer.
ENV TURBO_TEAM=team_Ao32Preb1GI1Ohd56uSdfxEZ
RUN npm install -g pnpm@12.26.0 && pnpm config set store-dir /pnpm/store
WORKDIR /app

# Stage 2: Prune
# The only stage that sees the whole repository. `turbo prune --docker` writes out/json (the
# package.json of @bitrate/docs and of each workspace package it depends on, plus a lockfile cut down
# to those importers) and out/full (their sources). Later stages copy from out/, so no other
# app's dependencies are installed and no other app's source reaches a build layer.
# Pinned to the root devDependency — bump both together.
FROM base AS pruner
RUN npm install -g turbo@2.11.7
COPY . .
RUN turbo prune @bitrate/docs --docker

# Stage 3: Development
FROM base AS development
COPY --from=pruner /app/out/json/ ./
# The root postinstall runs these two; they return early under the SKIP_* flags below, but node
# still has to find the files. turbo prune does not carry root-level scripts/.
COPY scripts/setup-graphify.mjs scripts/setup-rtk.mjs ./scripts/
RUN SKIP_GRAPHIFY_INSTALL=1 SKIP_RTK_INSTALL=1 pnpm install --frozen-lockfile
COPY --from=pruner /app/out/full/ ./
EXPOSE 3003
WORKDIR /app/apps/docs
CMD ["pnpm", "run", "start", "--host", "0.0.0.0"]

# Stage 4: Build
FROM base AS build
# Dev dependencies are needed even for a production build: the site is configured in TypeScript
# (docusaurus.config.ts), so the compiler has to be present. NODE_ENV stays unset here for the
# same reason — pnpm drops devDependencies when it is `production`.
COPY --from=pruner /app/out/json/ ./
# The root postinstall runs these two; they return early under the SKIP_* flags below, but node
# still has to find the files. turbo prune does not carry root-level scripts/.
COPY scripts/setup-graphify.mjs scripts/setup-rtk.mjs ./scripts/
RUN SKIP_GRAPHIFY_INSTALL=1 SKIP_RTK_INSTALL=1 pnpm install --frozen-lockfile
COPY --from=pruner /app/out/full/ ./
# Routed through turbo, not a plain pnpm script, so an unchanged source tree restores build/
# from the remote cache instead of rerunning docusaurus build. The secret mount is optional
# (required=false is the default), so a build without TURBO_TOKEN — a fork PR, a local
# docker build — just runs uncached.
RUN --mount=type=secret,id=turbo_token,env=TURBO_TOKEN \
    NODE_ENV=production pnpm exec turbo run build --filter=@bitrate/docs

# Stage 5: Production
FROM nginx:1.31-alpine AS production
# The nginx base is rebuilt upstream only every few weeks, while Alpine ships fixes for its
# packages (curl, brotli, ...) in between; upgrading here keeps the scan clean without
# waiting for a new tag.
RUN apk upgrade --no-cache
COPY --from=build /app/apps/docs/build /usr/share/nginx/html
COPY infra/nginx/static-site.conf /etc/nginx/nginx.conf
RUN chown -R nginx:nginx /usr/share/nginx/html
USER nginx
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=3s --start-period=10s --retries=3 \
  # 127.0.0.1, not localhost: /etc/hosts maps localhost to both 127.0.0.1 and ::1, wget tries the
  # IPv6 address first, and `listen 8080` binds IPv4 only — so the check was refused while the site
  # served correctly, and both containers sat marked unhealthy.
  CMD wget --quiet --tries=1 --spider http://127.0.0.1:8080/ || exit 1
CMD ["nginx", "-g", "daemon off;"]
